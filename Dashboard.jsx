import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../supabaseClient'

// 輪転機(発行)・バーン(焼却)を使えるユーザーのメールアドレス
const ADMIN_EMAIL = 'clack.situmon@gmail.com'

export default function Dashboard({ session }) {
  const userId = session.user.id
  const isAdmin = session.user.email === ADMIN_EMAIL

  const [profile, setProfile] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)

  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [sendError, setSendError] = useState('')
  const [sendSuccess, setSendSuccess] = useState('')
  const [sending, setSending] = useState(false)
  const [pulse, setPulse] = useState(false)

  const [mintAmount, setMintAmount] = useState('')
  const [mintError, setMintError] = useState('')
  const [mintBusy, setMintBusy] = useState(false)

  const loadData = useCallback(async () => {
    const { data: profileData } = await supabase
      .from('profiles')
      .select('id, username, balance')
      .eq('id', userId)
      .single()
    setProfile(profileData)

    const { data: txData } = await supabase
      .from('transactions')
      .select(
        `id, amount, created_at, type, sender_id, receiver_id,
         hidden_from_sender, hidden_from_receiver,
         sender:profiles!transactions_sender_id_fkey(username),
         receiver:profiles!transactions_receiver_id_fkey(username)`
      )
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order('created_at', { ascending: false })
      .limit(30)

    const visible = (txData || []).filter((tx) => {
      const hiddenForMe =
        (tx.sender_id === userId && tx.hidden_from_sender) ||
        (tx.receiver_id === userId && tx.hidden_from_receiver)
      return !hiddenForMe
    })
    setTransactions(visible)

    setLoading(false)
  }, [userId])

  useEffect(() => {
    loadData()
  }, [loadData])

  async function handleSend(e) {
    e.preventDefault()
    setSendError('')
    setSendSuccess('')

    const amt = parseInt(amount, 10)
    if (!recipient.trim()) {
      setSendError('送金相手のユーザー名を入力してください')
      return
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setSendError('正しいRune数を入力してください')
      return
    }

    setSending(true)
    const { error } = await supabase.rpc('transfer_rune', {
      receiver_username: recipient.trim().toLowerCase(),
      amount: amt,
    })
    setSending(false)

    if (error) {
      setSendError(error.message)
      return
    }

    setSendSuccess(`${recipient} に ${amt} Rune 送りました`)
    setRecipient('')
    setAmount('')
    setPulse(true)
    setTimeout(() => setPulse(false), 700)
    loadData()
  }

  async function handleMint() {
    setMintError('')
    const amt = parseInt(mintAmount, 10)
    if (!Number.isFinite(amt) || amt <= 0) {
      setMintError('正しい数値を入力してください')
      return
    }
    setMintBusy(true)
    const { error } = await supabase.rpc('mint_rune', { amount: amt })
    setMintBusy(false)
    if (error) {
      setMintError(error.message)
      return
    }
    setMintAmount('')
    setPulse(true)
    setTimeout(() => setPulse(false), 700)
    loadData()
  }

  async function handleBurn() {
    setMintError('')
    const amt = parseInt(mintAmount, 10)
    if (!Number.isFinite(amt) || amt <= 0) {
      setMintError('正しい数値を入力してください')
      return
    }
    setMintBusy(true)
    const { error } = await supabase.rpc('burn_rune', { amount: amt })
    setMintBusy(false)
    if (error) {
      setMintError(error.message)
      return
    }
    setMintAmount('')
    setPulse(true)
    setTimeout(() => setPulse(false), 700)
    loadData()
  }

  async function handleHide(txId) {
    await supabase.rpc('hide_transaction', { tx_id: txId })
    setTransactions((prev) => prev.filter((tx) => tx.id !== txId))
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  if (loading) {
    return <div className="center-msg">口座情報を読み込み中…</div>
  }

  return (
    <div className="dashboard">
      <div className="top-bar">
        <h1 className="brand">
          RUN<span className="brand-rune">I</span>C
        </h1>
        <div style={{ textAlign: 'right' }}>
          <div className="username-tag">@{profile?.username}</div>
          <button className="logout-link" onClick={handleLogout}>
            ログアウト
          </button>
        </div>
      </div>

      <div className="balance-tablet">
        <div className="balance-label">現在の残高</div>
        <div className={`balance-number ${pulse ? 'pulse' : ''}`}>
          {profile?.balance ?? 0}
        </div>
        <div className="balance-unit">RUNE</div>
      </div>

      <div className="send-form">
        <h2 className="section-title">Runeを送る</h2>
        <form onSubmit={handleSend}>
          <div className="send-row">
            <div className="field">
              <label>相手のユーザー名</label>
              <input
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="例: hanako_01"
              />
            </div>
            <div className="field" style={{ maxWidth: 140 }}>
              <label>数量</label>
              <input
                type="number"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>
          {sendError && <p className="error-text">{sendError}</p>}
          {sendSuccess && <p className="success-text">{sendSuccess}</p>}
          <button className="btn" type="submit" disabled={sending}>
            {sending ? '送信中…' : '送る'}
          </button>
        </form>
      </div>

      {isAdmin && (
        <div className="send-form mint-panel">
          <h2 className="section-title">造幣管理（Clack.Bank専用）</h2>
          <div className="send-row">
            <div className="field">
              <label>数量</label>
              <input
                type="number"
                min="1"
                value={mintAmount}
                onChange={(e) => setMintAmount(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>
          {mintError && <p className="error-text">{mintError}</p>}
          <div className="mint-actions">
            <button
              type="button"
              className="btn"
              onClick={handleMint}
              disabled={mintBusy}
            >
              {mintBusy ? '処理中…' : '輪転機を回転させる'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleBurn}
              disabled={mintBusy}
            >
              {mintBusy ? '処理中…' : 'バーン'}
            </button>
          </div>
        </div>
      )}

      <h2 className="section-title">取引履歴</h2>
      <div className="ledger">
        {transactions.length === 0 && (
          <div className="ledger-empty">まだ取引はありません</div>
        )}
        {transactions.map((tx) => {
          let label
          let isPositive

          if (tx.type === 'mint') {
            label = '輪転機で発行'
            isPositive = true
          } else if (tx.type === 'burn') {
            label = 'バーンで焼却'
            isPositive = false
          } else {
            const isOutgoing = tx.sender_id === userId
            isPositive = !isOutgoing
            label = isOutgoing ? (
              <>
                <span className="who">@{tx.receiver?.username}</span> へ送金
              </>
            ) : (
              <>
                <span className="who">@{tx.sender?.username}</span> から受取
              </>
            )
          }

          return (
            <div className="ledger-row" key={tx.id}>
              <div>
                <div className="ledger-desc">{label}</div>
                <div className="ledger-time">
                  {new Date(tx.created_at).toLocaleString('ja-JP')}
                </div>
              </div>
              <div className="ledger-right">
                <div className={`ledger-amount ${isPositive ? 'in' : 'out'}`}>
                  {isPositive ? '+' : '-'}
                  {tx.amount}
                </div>
                <button
                  type="button"
                  className="ledger-delete"
                  onClick={() => handleHide(tx.id)}
                  title="この履歴を削除"
                >
                  ×
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
