import {useEffect,useState,type FormEvent} from 'react'
import {Navigate,Outlet} from 'react-router-dom'
import {motion} from 'framer-motion'
import {API_BASE} from '@/services/api'

export function StaffAccess() {
  const [status,setStatus]=useState<'checking'|'login'|'ready'>('checking')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{
    const check=()=>fetch(`${API_BASE}/api/access/session`,{cache:'no-store',credentials:'include'}).then(r=>setStatus(r.ok?'ready':'login')).catch(()=>setStatus('login'))
    void check()
    const timer=setInterval(check,30000)
    window.addEventListener('focus',check)
    return ()=>{clearInterval(timer);window.removeEventListener('focus',check)}
  },[])
  async function login(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const values=new FormData(e.currentTarget)
    setBusy(true)
    try {
      const r=await fetch(`${API_BASE}/api/access/login`,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(values))})
      if(!r.ok)throw new Error((await r.json()).detail || 'Sign-in unavailable')
      setError('');setStatus('ready')
    } catch(e){setError(e instanceof Error?e.message:'Sign-in unavailable')}finally{setBusy(false)}
  }
  if(status==='checking') return <p role="status">Checking staff access…</p>
  if(status==='ready' && location.pathname==='/staff-login'){
    const next=new URLSearchParams(location.search).get('next') || ''
    return <Navigate replace to={/^\/admin(?:\/[a-z-]+)?$/.test(next)?next:'/admin'}/>
  }
  if(status==='ready')return <><div className="flex justify-end"><button onClick={async()=>{const r=await fetch(`${API_BASE}/api/access/logout`,{method:'POST',credentials:'include'});if(r.ok)setStatus('login')}}>Sign out</button></div><Outlet/></>
  return <section className="grid min-h-[65vh] place-items-center rounded-3xl bg-[#100c0e] p-6 text-white">
    <motion.form initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} onSubmit={login} className="grid w-full max-w-sm gap-5">
      <img src="/boat-brand.svg" width="90" alt="boAt"/><h1 className="text-3xl font-bold">Staff sign-in</h1>
      {['username','password'].map(name=><label key={name} className="grid gap-2 capitalize">{name}<input autoComplete={name==='username'?'username':'current-password'} name={name} type={name==='password'?'password':'text'} required className="rounded-xl border border-white/30 bg-white/5 p-3"/></label>)}
      {error&&<p role="alert">{error}</p>}<button disabled={busy} className="rounded-xl bg-[#bd092c] p-3 font-bold">{busy?'Signing in…':'Sign in'}</button>
    </motion.form></section>
}
