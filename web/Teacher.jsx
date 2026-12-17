import React, {useState} from 'react'

export default function Teacher({exit}) {
  const [key,setKey] = useState('')
  const [signedIn,setSignedIn] = useState(false)
  const [preview,setPreview] = useState(null)
  const [message,setMessage] = useState('')
  const [busy,setBusy] = useState(false)
  const [action,setAction] = useState('closed')
  const [published,setPublished] = useState(null)

  const [image,setImage] = useState('')
  const [scanNumber,setScanNumber] = useState(0)
  const [draft,setDraft] = useState(null)
  const [reading,setReading] = useState(false)

  async function choosePhoto(event) {
    const file = event.target.files[0]
    setImage('')
    setPreview(null)
    setMessage('')
    if (!file) return
    if (!['image/jpeg','image/png'].includes(file.type) || file.size>10000000) {
      setMessage('Select a JPG or PNG up to 10 MB.')
      return
    }
    setBusy(true)
    try {
      const photo = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      const scale = Math.min(1,1800 / Math.max(photo.width,photo.height))
      canvas.width = Math.round(photo.width * scale)
      canvas.height = Math.round(photo.height * scale)
      const context = canvas.getContext('2d')
      context.fillStyle = '#fff'
      context.fillRect(0,0,canvas.width,canvas.height)
      context.drawImage(photo,0,0,canvas.width,canvas.height)
      photo.close()
      setImage(canvas.toDataURL('image/jpeg',0.85))
    } catch {
      setMessage('Cannot read this image. Try another photo.')
    } finally {
      setBusy(false)
    }
  }

  async function readPhoto() {
    if (!image || busy) return
    if (!window.confirm('Send this demo image to Amazon Bedrock in Asia Pacific? A successful scan replaces the form fields.')) return
    setBusy(true)
    setReading(true)
    setPreview(null)
    setMessage('')
    try {
      const response = await fetch('/staff',{
        method:'POST', headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
        body:JSON.stringify({step:'extract',image})
      })
      const result = await response.json()
      if (!response.ok) {
        setMessage(result.error)
        return
      }
      setScanNumber(n=>n+1)
      setDraft(result.draft)
      setAction(result.draft.action ?? '')
    } catch {
      setMessage('Unable to read the notice. You can enter it manually.')
    } finally {
      setBusy(false)
      setReading(false)
    }
  }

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
          <details className="scan">
            <summary>Read a photo with Amazon Bedrock</summary>
            <p>Use fictional notices only. Remove personal details. JPG or PNG up to 10 MB.</p>
            <input aria-label="Notice photo" type="file" accept="image/jpeg,image/png" onChange={choosePhoto}/>
            {image && <img src={image} alt="Selected notice for comparison"/>}
            <button type="button" disabled={!image || busy} onClick={readPhoto}>{reading?'Reading photo…':'Read photo'}</button>
            {message && <p role="alert">{message}</p>}
          </details>
          <div key={scanNumber}>
          {draft && <p>AI draft · Compare every field with the photo. Fill missing details and check both languages.</p>}
          <div className="controls">
            <label>Reference<input name="id" defaultValue={draft?.id ?? ''} required placeholder="W05" maxLength="20"/></label>
            <label>Effective day<input name="date" type="date" required defaultValue={draft ? draft.date ?? '' : '2026-12-19'} min="2026-01-01" max="2030-12-31"/></label>
            <label>First class<input name="first" type="number" min="1" max="12" required defaultValue={draft ? draft.first ?? '' : '1'}/></label>
            <label>Last class<input name="last" type="number" min="1" max="12" required defaultValue={draft ? draft.last ?? '' : '8'}/></label>
          </div>
          <label>Decision<select required value={action} onChange={e=>setAction(e.target.value)}>
            <option value="">Select a decision</option>
            <option value="closed">Cancel regular classes</option>
            <option value="timing">Change start time</option>
          </select></label>
          {action==='timing' && <label>Start time (IST)<input name="time" defaultValue={draft?.time ?? ''} type="time" required/></label>}
          <label>Replaces (optional)<input name="replaces" defaultValue={draft?.replaces ?? ''} placeholder="Original reference, e.g. W01"/></label>
          <label>Notice in English<textarea name="english" defaultValue={draft?.english ?? ''} required maxLength="500"/></label>
          <label>Notice in Hindi<textarea lang="hi" name="hindi" defaultValue={draft?.hindi ?? ''} required maxLength="500"/></label>
          </div>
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
