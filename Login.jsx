import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) setError(error.message)
  }

  return (
    <div className="screen">
      <div className="card">
        <h1 className="brand">
          RUN<span className="brand-rune">I</span>C
        </h1>
        <p className="subtitle">口座にログインする</p>

        <form onSubmit={handleSubmit}>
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
            <label>パスワード</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <p className="error-text">{error}</p>}

          <button className="btn" type="submit" disabled={loading}>
            {loading ? '確認中…' : 'ログイン'}
          </button>
        </form>

        <p className="switch-link">
          口座をまだ持っていない方は <Link to="/signup">新規開設</Link>
        </p>
      </div>
    </div>
  )
}
