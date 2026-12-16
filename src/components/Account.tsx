import { useState } from 'react'
import { openLogin, skipLogin } from './LoginSheet'
import { signOut, syncNow, useSync, type SyncStatus } from '../sync'

const LABEL: Record<SyncStatus, string> = {
  off: '',
  'signed-out': '',
  syncing: 'Synchronisiere …',
  synced: 'Gespeichert',
  offline: 'Offline – wird später gespeichert',
  error: 'Fehler beim Speichern',
}

const time = (iso: string) => new Date(iso).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })

/** Account and sync status; the login itself is in LoginSheet. Hidden when Supabase isn't configured. */
export default function Account() {
  const { status, user, error, syncedAt } = useSync()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  if (status === 'off') return null

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
    } catch (e) {
      setMsg((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (user) {
    return (
      <div className="section">
        <div className="eyebrow">Konto</div>
        <div className="setting">
          <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.email}</span>
          <button className="btn soft sm" style={{ width: 'auto', padding: '8px 12px' }} onClick={() => { skipLogin(); void run(signOut) }} disabled={busy}>
            Abmelden
          </button>
        </div>
        <div className="small" style={{ color: status === 'error' ? 'var(--red)' : 'var(--muted)', lineHeight: '18px' }}>
          {LABEL[status]}
          {status === 'synced' && syncedAt && ` · ${time(syncedAt)}`}
          {status === 'error' && error && `: ${error}`}
          {(status === 'error' || status === 'offline') && (
            <>
              {' · '}
              <button className="link-btn" style={{ display: 'inline', padding: 0 }} onClick={() => void syncNow()}>Erneut versuchen</button>
            </>
          )}
        </div>
        {msg && <div className="small" style={{ color: 'var(--red)' }}>{msg}</div>}
      </div>
    )
  }

  return (
    <div className="section">
      <div className="eyebrow">Konto</div>
      <p className="small muted" style={{ margin: 0, lineHeight: '18px' }}>
        Melde dich an, um deinen Fortschritt in der Cloud zu speichern und auf allen Geräten zu nutzen.
      </p>
      <button className="btn primary sm" onClick={openLogin}>Anmelden</button>
    </div>
  )
}
