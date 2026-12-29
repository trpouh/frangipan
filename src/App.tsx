import { NavLink, Route, Routes, useLocation, Navigate } from 'react-router-dom'
import { lazy, Suspense, useEffect } from 'react'
import Today from './screens/Today'
import Lessons from './screens/Lessons'
import LessonRun from './screens/LessonRun'
import Review from './screens/Review'
import Practice from './screens/Practice'
import Cards, { DeckDetail } from './screens/Cards'
import Reading from './screens/Reading'
import Progress from './screens/Progress'
import Settings from './screens/Settings'
import Start from './screens/Start'
import LoginSheet from './components/LoginSheet'
import { setLang, useLang } from './course'
import { inferLang, useAppState } from './store'
import { TabBook, TabCards, TabHome, TabStats } from './components/Icons'

const DesignSheet = lazy(() => import('./screens/DesignSheet'))

const TAB_ROUTES = ['/', '/lektionen', '/karten', '/fortschritt']

function TabBar() {
  const { pathname } = useLocation()
  const show = TAB_ROUTES.includes(pathname) || pathname.startsWith('/karten/')
  if (!show) return null
  return (
    <nav className="tabbar">
      <NavLink to="/" end>{({ isActive }) => <><TabHome active={isActive} />Heute</>}</NavLink>
      <NavLink to="/lektionen"><TabBook />Lektionen</NavLink>
      <NavLink to="/karten"><TabCards />Karten</NavLink>
      <NavLink to="/fortschritt"><TabStats />Fortschritt</NavLink>
    </nav>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const lang = useLang()
  const state = useAppState()
  // devices from before there was a choice: continue with the course that has progress
  const known = lang ? null : inferLang(state)
  useEffect(() => {
    if (known) setLang(known)
  }, [known])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  if (!lang) {
    if (known) return null
    return <div className="app"><Start /><LoginSheet auto={false} /></div>
  }
  // key: every screen starts fresh in the other language
  return (
    <div className="app" key={lang}>
      <Routes>
        <Route path="/" element={<Today />} />
        <Route path="/lektionen" element={<Lessons />} />
        <Route path="/lektion/:id" element={<LessonRun />} />
        <Route path="/lernen" element={<Review />} />
        <Route path="/ueben/:kind" element={<Practice />} />
        <Route path="/lesen" element={<Reading />} />
        <Route path="/karten" element={<Cards />} />
        <Route path="/karten/:deck" element={<DeckDetail />} />
        <Route path="/fortschritt" element={<Progress />} />
        <Route path="/einstellungen" element={<Settings />} />
        <Route path="/design" element={<Suspense fallback={null}><DesignSheet /></Suspense>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <TabBar />
      <LoginSheet auto={pathname === '/'} />
    </div>
  )
}
