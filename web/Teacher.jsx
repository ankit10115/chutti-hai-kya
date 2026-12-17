import React, {useState} from 'react'

export default function Teacher({exit}) {
  const [key,setKey] = useState('')
  const [signedIn,setSignedIn] = useState(false)
  const [preview,setPreview] = useState(null)
  const [message,setMessage] = useState('')
  const [busy,setBusy] = useState(false)
  const [action,setAction] = useState('closed')
  const [published,setPublished] = useState(null)

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    const step = !signedIn ? 'login' : preview ? 'publish' : 'preview'
    const notice = {
      id:fields.id?.trim().toUpperCase(), replaces:fields.replaces?.trim().toUpperCase(),
      first:Number(fields.first), last:Number(fields.last), date:fields.date,
      action, time:fields.time, text:[fields.english,fields.hindi]
    }
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch('/staff',{
        method:'POST',
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
        body:JSON.stringify({step,notice,digest:preview?.digest})
      })
      const data = await response.json()
      if (!response.ok) {
        setPreview(null)
        setMessage(data.error)
        return
      }
      if (step==='login') setSignedIn(true)
      if (step==='preview') setPreview(data)
      if (step==='publish') setPublished(notice)
    } catch {
      setPreview(null)
      setMessage('Check the SAM server. If publishing was interrupted, check the parent view before retrying.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="staff">
    <header><strong>Teacher desk</strong><button disabled={busy} onClick={()=>exit()}>{signedIn?'Sign out':'Parent view'}</button></header>
    <p className="eyebrow">Local demo · Fictional notices</p>
    <h2>Pine Valley Demo School</h2>
    {published ? <section className="timing">
      <h2>Published {published.id}</h2>
      <p>Classes {published.first}–{published.last} · {published.date}</p>
      <button onClick={()=>exit(published)}>View as parent</button>
    </section> :
    <form key={String(signedIn)} onSubmit={submit} onChange={()=>{setPreview(null);setMessage('')}}>
      <fieldset disabled={busy}>
        {!signedIn ? <label>Teacher code from the SAM terminal
          <input type="password" autoComplete="off" required value={key} onChange={e=>setKey(e.target.value.trim())}/>
        </label> : <>
          <div className="controls">
            <label>Reference<input name="id" required placeholder="W05" maxLength="20"/></label>
            <label>Effective day<input name="date" type="date" required defaultValue="2026-12-19" min="2026-01-01" max="2030-12-31"/></label>
            <label>First class<input name="first" type="number" min="1" max="12" required defaultValue="1"/></label>
            <label>Last class<input name="last" type="number" min="1" max="12" required defaultValue="8"/></label>
          </div>
          <label>Decision<select value={action} onChange={e=>setAction(e.target.value)}>
            <option value="closed">Cancel regular classes</option>
            <option value="timing">Change start time</option>
          </select></label>
          {action==='timing' && <label>Start time (IST)<input name="time" type="time" required/></label>}
          <label>Replaces (optional)<input name="replaces" placeholder="Original reference, e.g. W01"/></label>
          <label>Notice in English<textarea name="english" required maxLength="500"/></label>
          <label>Notice in Hindi<textarea lang="hi" name="hindi" required maxLength="500"/></label>
          {preview && <section>
            <strong>Review the change</strong>
            {preview.rows.map(row=><p key={row.grade}>Class {row.grade} · {row.before} → {row.after}</p>)}
            <small>Check both translations and the date before publishing.</small>
          </section>}
        </>}
        {message && <p role="alert">{message}</p>}
        <button type="submit">{busy?'Please wait…':!signedIn?'Sign in':preview?'Publish notice':'Preview changes'}</button>
      </fieldset>
    </form>}
  </main>
}
