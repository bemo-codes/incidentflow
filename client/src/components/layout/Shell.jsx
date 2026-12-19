import { leaveDemo } from '../../services/api'
import Commands from './Commands'
import { useContext, useState, useEffect } from 'react'
import { NavLink, Navigate, Outlet, useLocation, Link } from 'react-router-dom'
import { Activity, LayoutDashboard, Settings, ChartPie, RefreshCw, Plus, PanelLeft, Menu, Sun, Moon, RotateCcw, FlaskConical, ChevronsUpDown, LogOut, ChevronRight } from 'lucide-react'
import { Session } from '../../context/Session'
import { Theme } from '../../context/Theme'
import { Stats } from '../../context/Stats'
import { useResource } from '../../hooks/useResource'
import { Avatar, Brand } from '../common/Brand'
import { Dialog } from '../common/Controls'

export const links = [['/',LayoutDashboard,'Overview'],['/incidents',Activity,'Incidents'],['/analytics',ChartPie,'Analytics'],['/settings',Settings,'Settings']]

function Navigation({ user, logout, active, close }) {
  return <>
    <nav aria-label="Workspace">
      <small className="eyebrow">Workspace</small>
      {links.map(([url,Icon,label]) => <NavLink key={url} to={url} title={label} aria-label={label} onClick={close}>
        <Icon/><span>{label}</span>
        {url === '/incidents' && active != null && <b className="count" title="Active incidents">{active}</b>}
      </NavLink>)}
    </nav>
    <details className="account" onKeyDown={e => { if (e.key === 'Escape') e.currentTarget.open = false }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false }}>
      <summary aria-label={'Account for '+user.name}><Avatar name={user.name}/><span>{user.name}</span><ChevronsUpDown/></summary>
      <div className="panel">
        <Link className="button quiet" to="/settings" onClick={close}><Settings/>Settings</Link>
        <button className="quiet" onClick={logout}><LogOut/>{user.demo ? 'Exit demo' : 'Sign out'}</button>
      </div>
    </details>
  </>
}

export default function Shell() {
  const { user } = useContext(Session)
  const location = useLocation()
  return user ? <Workspace/> : <Navigate replace to="/login" state={{ from: location }}/>
}

function Workspace() {
  const { user, logout, refresh } = useContext(Session)
  const { theme, setTheme } = useContext(Theme)
  const { pathname } = useLocation()
  const [compact, collapse] = useState(() => {
    try { return window.localStorage?.getItem('sidebar') === 'compact' }
    catch { return false }
  })
  const [mobile, menu] = useState(false)
  const settings = pathname === '/settings'
  const stats = useResource(settings ? null : '/incidents/stats')
  const page = links.find(([url]) => url === pathname)?.[2]
  const detail = pathname.startsWith('/incidents/')
  const light = theme === 'light' || (theme === 'system' && window.matchMedia?.('(prefers-color-scheme: light)').matches)
  const toggle = () => setTheme(light ? 'dark' : 'light')
  useEffect(() => { menu(false) }, [pathname])
  function resize() {
    collapse(!compact)
    try { window.localStorage?.setItem('sidebar', compact ? 'expanded' : 'compact') }
    catch { /* Keep the preference in memory. */ }
  }
  const navigation = <Navigation user={user} logout={logout} active={stats.data?.active} close={() => menu(false)}/>
  return <Stats.Provider value={stats}>
    <div className={'shell'+(compact?' compact':'')}>
      <a className="skip" href="#content">Skip to content</a>
      <aside className="rail desktop">
        <div className="rail-head"><Brand/><button className="icon" aria-label={compact?'Expand sidebar':'Collapse sidebar'} onClick={resize}><PanelLeft/></button></div>
        {navigation}
      </aside>
      {mobile && <Dialog title="IncidentFlow" close={() => menu(false)}><div className="rail">{navigation}</div></Dialog>}
      <div>
        <header className="topbar">
          <div className="crumb">
            <button className="icon mobile" aria-label="Open navigation" onClick={() => menu(true)}><Menu/></button>
            {detail ? <><Link to="/incidents">Incidents</Link><ChevronRight/><span>Details</span></> : <strong>{page || 'Workspace'}</strong>}
          </div>
          <div className="tools">
            <Commands links={links} toggle={toggle}/>
            {stats.updated && <time key={+stats.updated}>Stats updated {stats.updated.toLocaleTimeString()}</time>}
            {!settings && <button className="icon" aria-label="Refresh" title="Refresh" disabled={!!stats.loading} onClick={refresh}><RefreshCw className={stats.loading?'spin':''}/></button>}
            <button className="icon" onClick={toggle} aria-label="Toggle appearance" title="Toggle appearance">{light?<Moon/>:<Sun/>}</button>
            {!settings && <Link className="button primary" aria-label="New incident" to="/incidents?create=1"><Plus/><span>New incident</span></Link>}
          </div>
        </header>
        {user.demo && <section aria-label="Demo controls" className="demo-bar row spread">
          <div className="row"><strong><FlaskConical aria-hidden="true"/> Demo</strong>
            <span>Sample data · Changes stay in this tab</span></div>
          <div className="row">
            <button className="quiet" onClick={() => leaveDemo(true)}><RotateCcw aria-hidden="true"/>Reset demo</button>
            <button onClick={logout}>Exit demo</button>
          </div>
        </section>}
        <main id="content" tabIndex={-1} className="workspace stack"><Outlet/></main>
      </div>
    </div>
  </Stats.Provider>
}
