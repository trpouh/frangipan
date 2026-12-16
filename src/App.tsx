import { NavLink, Route, Routes, useLocation, Navigate } from 'react-router-dom'
import { lazy, Suspense, useEffect } from 'react'
import Today from './screens/Today'
import Lessons from './screens/Lessons'
import LessonRun from './screens/LessonRun'
import Review from './screens/Review'
import Practice from './screens/Practice'
import Cards, { DeckDetail } from './screens/Cards'
import Progress from './screens/Progress'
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
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="app">
      <Routes>
        <Route path="/" element={<Today />} />
        <Route path="/lektionen" element={<Lessons />} />
        <Route path="/lektion/:id" element={<LessonRun />} />
        <Route path="/lernen" element={<Review />} />
        <Route path="/ueben/:kind" element={<Practice />} />
        <Route path="/karten" element={<Cards />} />
        <Route path="/karten/:deck" element={<DeckDetail />} />
        <Route path="/fortschritt" element={<Progress />} />
        <Route path="/design" element={<Suspense fallback={null}><DesignSheet /></Suspense>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <TabBar />
    </div>
  )
}
