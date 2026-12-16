import { useEffect, useState, useSyncExternalStore } from 'react'
import { signIn, useSync } from '../sync'

/*
 * „Fortschritt sichern“: slides up once at the start when nobody is signed in, later via the
 * hint on the home screen or the account section. Users are created in the Supabase dashboard.
 */

const KEY = 'franigpan:no-login'
let open = false
/** the learner chose „Ohne Login nutzen“ on this device */
let skipped = (() => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
})()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function openLogin() {
  open = true
  emit()
}
/** Close the sheet and don't show it again by itself. */
export function skipLogin() {
  open = false
  skipped = true
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    /* ignore */
  }
  emit()
}
function closeLogin() {
  open = false
  emit()
}

/** `auto`: also show without being asked, unless the learner declined before */
export default function LoginSheet({ auto }: { auto: boolean }) {
  const { status, ready, user } = useSync()
  const isOpen = useSyncExternalStore(subscribe, () => open)
  const isSkipped = useSyncExternalStore(subscribe, () => skipped)
  useEffect(() => {
    if (user) closeLogin()
  }, [user])
  if (status === 'off' || !ready || user || !(isOpen || (auto && !isSkipped))) return null
  return <Sheet />
}

function Sheet() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && skipLogin()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      await signIn(email.trim(), password)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-bg" onClick={skipLogin}>
      <form
        className="modal" role="dialog" aria-modal="true" aria-labelledby="login-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h2 className="title" id="login-title">Fortschritt sichern</h2>
          <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: '22px' }}>
            Melde dich an, damit deine Karten und Lektionen auf jedem Gerät erhalten bleiben.
          </p>
        </div>
        <div className="field">
          <label htmlFor="login-email">E-Mail</label>
          <input id="login-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="login-password">Passwort</label>
          <div className={`password ${error ? 'bad' : ''}`}>
            <input id="login-password" type={show ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="off" required
              value={password} aria-describedby={error ? 'login-error' : undefined} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShow(!show)}>{show ? 'Verbergen' : 'Anzeigen'}</button>
          </div>
          {error && <div id="login-error" role="alert" className="small" style={{ color: 'var(--red-dark)' }}>{error}</div>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 4 }}>
          <button className="btn primary" disabled={busy || !email.includes('@') || !password}>{busy ? 'Anmelden …' : 'Anmelden'}</button>
          <button type="button" className="btn soft" onClick={skipLogin}>Ohne Login nutzen</button>
        </div>
      </form>
    </div>
  )
}
