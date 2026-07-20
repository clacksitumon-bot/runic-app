-- ============================================================
-- Runic: DB schema for Supabase
-- Supabaseダッシュボード → SQL Editor に貼り付けて実行してください
-- ============================================================

-- 1. ユーザーごとのプロフィール（残高を含む）
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  balance bigint not null default 100,
  created_at timestamptz not null default now()
);

-- 2. 送金履歴（台帳）
create table if not exists transactions (
  id bigint generated always as identity primary key,
  sender_id uuid not null references profiles(id),
  receiver_id uuid not null references profiles(id),
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now()
);

-- 3. 新規ユーザー登録時に自動でprofilesを作成（初期配布100 Rune）
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, balance)
  values (new.id, new.raw_user_meta_data->>'username', 100);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- 4. 送金処理（原子的に実行：片方だけ失敗することがない）
create or replace function transfer_rune(receiver_username text, amount bigint)
returns void as $$
declare
  sender uuid := auth.uid();
  receiver uuid;
  sender_balance bigint;
begin
  if amount is null or amount <= 0 then
    raise exception 'Runeは1以上の数量を指定してください';
  end if;

  select id into receiver from profiles where username = receiver_username;
  if receiver is null then
    raise exception 'そのユーザー名は見つかりません';
  end if;

  if receiver = sender then
    raise exception '自分自身には送れません';
  end if;

  select balance into sender_balance from profiles where id = sender for update;
  if sender_balance < amount then
    raise exception '残高が足りません';
  end if;

  update profiles set balance = balance - amount where id = sender;
  update profiles set balance = balance + amount where id = receiver;

  insert into transactions (sender_id, receiver_id, amount)
  values (sender, receiver, amount);
end;
$$ language plpgsql security definer;

grant execute on function transfer_rune(text, bigint) to authenticated;

-- 5. セキュリティ設定（RLS）
alter table profiles enable row level security;
alter table transactions enable row level security;

-- 誰のプロフィールも閲覧可（送金相手をユーザー名検索できるように）
drop policy if exists "profiles are viewable by authenticated users" on profiles;
create policy "profiles are viewable by authenticated users"
  on profiles for select
  using (auth.role() = 'authenticated');

-- 自分が関わる取引だけ閲覧可
drop policy if exists "users can view own transactions" on transactions;
create policy "users can view own transactions"
  on transactions for select
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

-- 注意: profiles/transactionsへのdirect insert/updateポリシーは意図的に設定していません。
-- 残高の変更は必ずtransfer_rune()関数（security definer）経由でのみ行われます。
