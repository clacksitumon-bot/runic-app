# Runic セットアップ手順

「口座を作るとRuneがもらえて、人に送ったりもらったりできる」サイトです。
React (Vite) + Supabase（認証・データベース） + Vercel（公開）で動きます。無料枠で十分足ります。

---

## 1. Supabaseプロジェクトを作る

1. https://supabase.com にアクセスし、GitHubアカウント等で登録
2. 「New project」でプロジェクトを作成（リージョンは Northeast Asia (Tokyo) がおすすめ）
3. 作成できたら、左メニューの **SQL Editor** を開く
4. このフォルダの `sql/schema.sql` の中身を全部コピーして貼り付け、**Run** を押す
   → `profiles`（口座残高）と `transactions`（送金履歴）のテーブルと、送金用の関数ができます

5. 左メニューの **Authentication → Providers → Email** で、テスト中は
   「Confirm email」をオフにしておくと、確認メールなしですぐログインできて動作確認が楽です
   （本番公開時はオンに戻すことをおすすめします）

6. 左メニューの **Project Settings → API** を開き、以下をメモする
   - Project URL
   - anon public キー

---

## 2. ローカルで動かす

```bash
# 依存パッケージのインストール
npm install

# .env.exampleをコピーして.envを作成
cp .env.example .env
```

`.env` を開いて、さきほどメモした値を入力：

```
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxxxxxxxxxxxxxxxxxxxxxxx
```

起動：

```bash
npm run dev
```

`http://localhost:5173` が開くので、口座開設 → ログイン → 送金の流れを試してください。
（開設すると自動で100 Rune付与されます。2つメールアドレスを用意して2口座作ると送金テストができます）

---

## 3. インターネットに公開する（Vercel）

1. https://vercel.com にアクセスしGitHubで登録
2. このフォルダをGitHubリポジトリにpush
3. Vercelで「Add New → Project」からそのリポジトリを選択
4. 「Environment Variables」に `.env` と同じ2つの値を追加
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deployを押す → 数十秒でURLが発行され、誰でもアクセスできるようになります

---

## 仕組みのポイント

- 送金は `transfer_rune()` というデータベース関数の中で「送信者の残高を減らす」「受信者の残高を増やす」を
  1つの処理としてまとめて行っているので、途中で失敗してもRuneが消えたり増えたりしません。
- 残高の直接書き換えはブラウザ側からはできないようにしてあります（RLSで保護）。
  必ずこの関数を経由するので、不正な残高操作を防げます。
- 初期配布Rune数（現在100）は `sql/schema.sql` の `handle_new_user()` 内の `100` を変更すれば調整できます。

## 追加機能（v2）

- **取引履歴の削除**: 各取引の右にある「×」ボタンで、自分の画面からだけ履歴を消せます（相手側の履歴は残ります）
- **輪転機・バーン**: `clack.situmon@gmail.com` でログインした場合だけ、ダッシュボードに「造幣管理」欄が表示され、Runeの発行(輪転機)・焼却(バーン)ができます

### 反映方法

すでに`sql/schema.sql`を実行済みの場合、追加で `sql/migration_v2.sql` の中身をSupabaseのSQL Editorに貼り付けて実行してください。これだけで上記の機能が使えるようになります（既存のテーブルやデータは消えません）。

管理者のメールアドレスを変更したい場合は、2箇所を書き換えてください。
- `sql/migration_v2.sql` 内の `'clack.situmon@gmail.com'`（2箇所）
- `src/pages/Dashboard.jsx` 内の `ADMIN_EMAIL` 定数

## 今後の拡張アイデア

- 管理者だけがRuneを新規発行できる機能
- 送金にメッセージを添えられるようにする
- ユーザー検索・プロフィール画像
- 通知（送金を受け取ったらメール等で知らせる）
