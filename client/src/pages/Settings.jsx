import { useContext } from 'react'
import { Check, LogOut, Moon, Sun, Monitor } from 'lucide-react'
import { Session } from '../context/Session'
import { Theme } from '../context/Theme'
import { Avatar } from '../components/common/Brand'

export default function Settings() {
  const { user, logout } = useContext(Session)
  const { theme, setTheme } = useContext(Theme)
  return <div className="settings stack">
    <h1>Settings</h1>
    <section className="panel stack">
      <h2>Account</h2>
      <div className="row"><Avatar name={user.name}/>
        <div><strong>{user.name}</strong><p>{user.email}</p></div>
      </div>
    </section>
    <section className="panel stack">
      <h2 id="appearance">Appearance</h2>
      <div className="themes" role="group" aria-labelledby="appearance">
        {[[Sun,'Light'],[Moon,'Dark'],[Monitor,'System']].map(([Icon,label]) => {
          const value = label.toLowerCase()
          const selected = theme === value
          return <button key={label} aria-pressed={selected} onClick={() => setTheme(value)}>
            <span aria-hidden="true" className={'preview '+value}><i/><i/><i/></span>
            <span className="row"><Icon/>{label}{selected && <Check/>}</span>
          </button>
        })}
      </div>
      <small>System follows your device’s color preference.</small>
    </section>
    <section className="panel row spread">
      <div><h2>Session</h2><p>{user.demo ? 'Exiting clears your demo changes.' : 'Signing out ends this browser session.'}</p></div>
      <button onClick={logout}><LogOut/>{user.demo ? 'Exit demo' : 'Sign out'}</button>
    </section>
  </div>
}
