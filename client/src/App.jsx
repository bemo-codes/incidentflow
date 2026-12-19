import { Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './context/Theme'
import { SessionProvider } from './context/Session'
import Shell from './components/layout/Shell'
import Overview from './pages/Overview'
import Incidents from './pages/Incidents'
import IncidentDetail from './pages/IncidentDetail'
import { lazy, Suspense } from 'react'
import Settings from './pages/Settings'
import NotFound from './pages/NotFound'
import Auth from './pages/Auth'

const Analytics = lazy(() => import('./pages/Analytics'))

export default function App() {
  return <ThemeProvider><SessionProvider><Routes>
    <Route path="/login" element={<Auth key="login"/>}/>
    <Route path="/register" element={<Auth key="register"/>}/>
    <Route element={<Shell/>}>
      <Route index element={<Overview/>}/>
      <Route path="incidents" element={<Incidents/>}/>
      <Route path="incidents/:id" element={<IncidentDetail/>}/>
      <Route path="analytics" element={<Suspense fallback={<p>Loading analytics…</p>}><Analytics/></Suspense>}/>
      <Route path="settings" element={<Settings/>}/>
      <Route path="*" element={<NotFound/>}/>
    </Route>
  </Routes></SessionProvider></ThemeProvider>
}
