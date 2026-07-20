-- ============================================================
-- Runic: 追加機能マイグレーション
-- Supabaseダッシュボード → SQL Editor に貼り付けて実行してください
-- (最初のschema.sqlをすでに実行済みであることが前提です)
-- ============================================================

-- 1. 取引に「種類」と「非表示フラグ」を追加
--    種類: transfer(通常送金) / mint(輪転機で発行) / burn(焼却)
--    非表示フラグ: 自分の画面からだけ取引を消せるようにする(相手の履歴には残る)
alter table transactions
  add column if not exists type text not null default 'transfer'
    check (type in ('transfer', 'mint', 'burn'));

alter table transactions
  add column if not exists hidden_from_sender boolean not null default false;

alter table transactions
  add column if not exists hidden_from_receiver boolean not null default false;

-- mint(発行)はsender_idなし、burn(焼却)はreceiver_idなしになるため、NOT NULL制約を外す
alter table transactions alter column sender_id drop not null;
alter table transactions alter column receiver_id drop not null;

-- 2. 取引を自分の画面からだけ削除(非表示)する関数
create or replace function hide_transaction(tx_id bigint)
returns void as $$
declare
  uid uuid := auth.uid();
begin
  update transactions
  set
    hidden_from_sender = case when sender_id = uid then true else hidden_from_sender end,
    hidden_from_receiver = case when receiver_id = uid then true else hidden_from_receiver end
  where id = tx_id and (sender_id = uid or receiver_id = uid);
end;
$$ language plpgsql security definer;

grant execute on function hide_transaction(bigint) to authenticated;

-- 3. 輪転機(発行)機能: 指定したメールアドレスのユーザーだけが使える
create or replace function mint_rune(amount bigint)
returns void as $$
declare
  uid uuid := auth.uid();
begin
  if auth.email() is distinct from 'clack.situmon@gmail.com' then
    raise exception '輪転機を回せるのはClack.Bankだけです';
  end if;

  if amount is null or amount <= 0 then
    raise exception '数量は1以上を指定してください';
  end if;

  update profiles set balance = balance + amount where id = uid;

  insert into transactions (sender_id, receiver_id, amount, type)
  values (null, uid, amount, 'mint');
end;
$$ language plpgsql security definer;

grant execute on function mint_rune(bigint) to authenticated;

-- 4. バーン(焼却)機能: 同じく指定したメールアドレスのユーザーだけが使える
create or replace function burn_rune(amount bigint)
returns void as $$
declare
  uid uuid := auth.uid();
  bal bigint;
begin
  if auth.email() is distinct from 'clack.situmon@gmail.com' then
    raise exception 'バーンできるのはClack.Bankだけです';
  end if;

  if amount is null or amount <= 0 then
    raise exception '数量は1以上を指定してください';
  end if;

  select balance into bal from profiles where id = uid for update;
  if bal < amount then
    raise exception '残高が足りません';
  end if;

  update profiles set balance = balance - amount where id = uid;

  insert into transactions (sender_id, receiver_id, amount, type)
  values (uid, null, amount, 'burn');
end;
$$ language plpgsql security definer;

grant execute on function burn_rune(bigint) to authenticated;
