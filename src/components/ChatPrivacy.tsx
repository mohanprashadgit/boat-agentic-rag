import { useState } from 'react'
import { API_BASE } from '@/services/api'

export function ChatPrivacy({accepted,declined}:{accepted:()=>void;declined:()=>void}) {
  const [section,show]=useState<'summary'|'privacy'|'terms'>('summary')
  const [error,setError]=useState('')
  const [saving,setSaving]=useState(false)
  async function accept(){
    if (saving) return
    setSaving(true)
    setError('')
    try {
      const r=await fetch(`${API_BASE}/api/access/consent`,{method:'POST',credentials:'include'})
      if (r.status === 503) {
        setError('Chat is temporarily unavailable. You can still browse products.')
        return
      }
      if(!r.ok)throw new Error()
      accepted()
    }catch{setError('Could not save your choice. Please try again.')}
    finally{setSaving(false)}
  }
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-4">
    <section role="dialog" aria-modal="true" aria-labelledby="chat-consent-title" className="grid max-w-md gap-4 rounded-3xl bg-[var(--bg-surface)] p-7 shadow-xl">
      <h2 id="chat-consent-title" className="text-2xl font-bold">{section==='privacy'?'Privacy Policy':section==='terms'?'Terms':'Before you chat'}</h2>
      <p>{section==='terms'?'The assistant uses catalog and support records. Confirm current prices, availability and warranty terms with the official source before purchase.':
      'We store your messages and recommendations. Authorized staff can review your chats to answer questions, understand customer demand and improve the service. Messages are processed by Gemini. Avoid sharing sensitive personal information.'}</p>
      <p>You can delete this browser’s saved conversations from the chat page. You can browse products without accepting.</p>
      <div className="flex gap-4 underline"><button onClick={()=>show('privacy')}>Privacy Policy</button><button onClick={()=>show('terms')}>Terms</button></div>
      {error&&<p role="alert">{error}</p>}<div className="flex justify-end gap-4"><button disabled={saving} onClick={declined}>Decline</button><button autoFocus disabled={saving} className="rounded-xl bg-[#bd092c] px-5 py-2 font-semibold !text-white disabled:opacity-70" onClick={accept}>{saving ? 'Saving…' : 'Accept'}</button></div>
    </section></div>
}
