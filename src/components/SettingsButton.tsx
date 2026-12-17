import { Link } from 'react-router-dom'
import { useSync } from '../sync'
import { Gear } from './Icons'

/** Opens the settings; the dot reminds that the progress is only saved on this device. */
export default function SettingsButton() {
  const { status, ready } = useSync()
  const unsaved = ready && status === 'signed-out'
  return (
    <Link to="/einstellungen" className="gear" aria-label={unsaved ? 'Einstellungen – nicht angemeldet' : 'Einstellungen'}>
      <Gear />
      {unsaved && <i />}
    </Link>
  )
}
