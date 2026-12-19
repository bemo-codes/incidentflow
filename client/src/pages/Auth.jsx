import { Eye, EyeOff, Mail, Lock, User, LoaderCircle, Play } from 'lucide-react'
import { Brand } from '../components/common/Brand'
import Signal from '../components/common/Signal'
import { useContext, useState } from 'react'
import { useLocation, Link, Navigate } from 'react-router-dom'
import { Session } from '../context/Session'
import { api } from '../services/api'
import { credentials } from '../utils/validation'

export default function Auth() {
  const { user, signIn } = useContext(Session)
  const { pathname, state } = useLocation()
  const register = pathname === '/register'
  const [visible, show] = useState({})
  const [busy, wait] = useState(false)
  const [error, report] = useState('')
  if (user) return <Navigate replace to={state?.from || '/'}/>
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    wait(true)
    report('')
    try {
      const body = credentials(Object.fromEntries(new FormData(event.currentTarget)))
      signIn((await api('/auth'+pathname, 'POST', body)).user)
    } catch (e) { report(e.message) } finally { wait(false) }
  }
  function field(name, label, Icon, autoComplete, type = 'text') {
    const password = type === 'password'
    const shown = visible[name]
    return <div className="stack auth-field">
      <label htmlFor={name}>{label}</label>
      <div className="input-icon">
        <Icon aria-hidden="true"/>
        <input id={name} name={name} type={shown?'text':type} autoComplete={autoComplete} required
          maxLength={name==='name'?80:name==='email'?254:undefined}
          placeholder={name==='email'?'you@example.com':name==='name'?'Full name':undefined}/>
        {password && <button type="button" className="icon" aria-label={(shown?'Hide ':'Show ')+label.toLowerCase()}
          onClick={() => show({...visible,[name]:!shown})}>{shown?<EyeOff/>:<Eye/>}</button>}
      </div>
    </div>
  }
  return <main className="auth">
    <section className="auth-art">
      <Brand/><Signal/>
      <div><h2>From first alert to resolution.</h2>
        <p>Track incidents, investigate failures and keep every resolution in context.</p></div>
    </section>
    <section className="auth-side">
      <form onSubmit={submit} aria-busy={busy}>
        <Brand/>
        <div><h1>{register?'Create account':'Welcome back'}</h1>
          <p>{register?'Set up your incident workspace.':'Sign in to your IncidentFlow workspace.'}</p></div>
        {register && field('name','Name',User,'name')}
        {field('email','Email',Mail,'email','email')}
        {field('password','Password',Lock,register?'new-password':'current-password','password')}
        {register && <><small>At least 8 characters, up to 72 UTF-8 bytes.</small>
          {field('confirmation','Confirm password',Lock,'new-password','password')}</>}
        {error && <div role="alert">{error}</div>}
        <button className="primary" disabled={busy}>{busy && <LoaderCircle className="spin"/>}{register?'Register':'Sign in'}</button>
        {!busy && <div className="demo-entry">
          <a className="button" href="/demo"><Play aria-hidden="true"/>Try demo</a>
          <small>Explore 24 sample incidents without an account.</small>
        </div>}
        {!busy && <p className="center">{register?'Already registered? ':'New to IncidentFlow? '}
          <Link state={state} to={register?'/login':'/register'}>{register?'Sign in':'Create account'}</Link></p>}
      </form>
    </section>
  </main>
}
