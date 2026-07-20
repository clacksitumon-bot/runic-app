import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function Signup() {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const cleanUsername = username.trim().toLowerCase()
    if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
      setError('ユーザー名は英数字と_のみ、3〜20文字で入力してください')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username: cleanUsername },
      },
    })
    setLoading(false)

    if (error) {
      if (error.message.includes('duplicate') || error.message.includes('unique')) {
        setError('そのユーザー名は既に使われています')
      } else {
        setError(error.message)
      }
      return
    }
    setDone(true)
  }

  if (done) {
    return (
      <div className="screen">
        <div className="card">
          <h1 className="brand">
            RUN<span className="brand-rune">I</span>C
          </h1>
          <p className="subtitle">口座開設が完了しました</p>
          <p className="success-text">
            確認メールを送信しました。メール内のリンクを開いてからログインしてください </p>
          <Link to="/login">
            <button className="btn">ログイン画面へ</button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="screen">
      <div className="card">
        <h1 className="brand">
          RUN<span className="brand-rune">I</span>C
        </h1>
        <p className="subtitle">新しい口座を開設する</p>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>ユーザー名（送金相手に指定されます）</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="例: hanako_01"
              required
            />
          </div>
          <div className="field">
            <label>メールアドレス</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>パスワード（6文字以上）</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>

          {error && <p className="error-text">{error}</p>}

          <button className="btn" type="submit" disabled={loading}>
            {loading ? '作成中…' : '口座を開設する'}
          </button>
        </form>

        <p className="switch-link">
          既に口座をお持ちの方は <Link to="/login">ログイン</Link>
        </p>
      </div>
    </div>
  )
}
