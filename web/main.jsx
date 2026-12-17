import React, {useEffect, useState} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import Teacher from './Teacher.jsx'

function App() {
  const [staff,setStaff] = useState(false)
  const [hi, setHi] = useState(false)
  const [grade, setGrade] = useState('5')
  const [date, setDate] = useState('2026-12-18')
  const [response, setResponse] = useState(null)
  const [retry, setRetry] = useState(0)
  const t = (english,hindi) => hi ? hindi : english
  const comparisonGrade = Number(grade) <= 8 ? '9' : '5'
  const query = new URLSearchParams({school:'pine',grade,date}).toString()
  const result = response?.query === query ? response.data : null
  useEffect(() => {document.documentElement.lang = hi ? 'hi' : 'en'},[hi])
  useEffect(() => {
    if (!date) return
    const controller = new AbortController()
    async function load() {
      try {
        const res = await fetch('/status?' + query, {signal:controller.signal})
        if (!res.ok) throw Error()
        const data = await res.json()
        if (!controller.signal.aborted) setResponse({query,data})
      } catch {
        if (!controller.signal.aborted) setResponse({query,data:{status:'error'}})
      }
    }
    load()
    return () => controller.abort()
  },[query,retry])
  const day = date && new Date(date+'T00:00:00Z').toLocaleDateString(hi?'hi-IN':'en-IN',
    {weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'})
  const titles = {
    closed:t('Regular classes cancelled','नियमित कक्षाएँ रद्द हैं'),
    timing:t('Classes start at ','कक्षाएँ शुरू होंगी · ') + result?.time + ' IST',
    unknown:t('No current notice','कोई लागू सूचना नहीं मिली'),
    conflict:t('Notices disagree','सूचनाओं में अंतर है'),
    error:t('Could not check','जाँच नहीं हो सकी')
  }
  if (staff) return <Teacher exit={notice=>{
    if (notice) {
      setGrade(String(notice.first))
      setDate(notice.date)
    }
    setResponse(null)
    setRetry(value=>value+1)
    setStaff(false)
  }}/>
  return <main>
    <header><strong><i>✳</i> Chutti Hai Kya?</strong>
      <button onClick={()=>setHi(!hi)}>{t('हिन्दी','English')}</button>
    </header>
    <p className="eyebrow">{t('School demo · Fictional notices','स्कूल डेमो · काल्पनिक सूचनाएँ')}</p>
    <h1>{t('Is there school?','क्या स्कूल है?')}</h1>
    <p className="school">Pine Valley Demo School · {t('Ranchi','राँची')}</p>
    <div className="controls">
      <label>{t('Class','कक्षा')}
        <select value={grade} onChange={e=>setGrade(e.target.value)}>
          {Array.from({length:12},(_,i)=><option key={i} value={i+1}>{t('Class','कक्षा')} {i+1}</option>)}
        </select>
      </label>
      <label>{t('School date','तारीख')}
        <input type="date" value={date} min="2026-01-01" max="2030-12-31" onChange={e=>setDate(e.target.value)}/>
      </label>
    </div>
    <section aria-live="polite" className={result?.status} key={query}>
      <b>{t('Class','कक्षा')} {grade} · {day}</b>
      <h2>{!date ? t('Choose a date','तारीख चुनें') : result ? titles[result.status] : t('Checking…','जाँच जारी है…')}</h2>
      {['conflict','unknown'].includes(result?.status) && <p>{t('Please confirm with the school.','कृपया स्कूल से पुष्टि करें।')}</p>}
      {result?.status === 'error' && <button onClick={()=>{setResponse(null);setRetry(retry+1)}}>{t('Retry','दोबारा जाँचें')}</button>}
      {result?.sources?.map(n=><article key={n.id}>
        <p>{t('Applies to classes','लागू कक्षाएँ')} {n.first}–{n.last}
        {n.replaces && t(' · Replaces ',' · इस दिन बदली गई सूचना ') + n.replaces}</p>
        <details><summary>{t('Read notice','सूचना पढ़ें')} {n.id}</summary>
        <p>{n.text[Number(hi)]}</p></details>
      </article>)}
      {result?.previous?.map(n=><details key={n.id}><summary>{t('Previous notice','पुरानी सूचना')} {n.id}</summary><p>{n.text[Number(hi)]}</p></details>)}
    </section>
    <footer>
      <button onClick={() => {
        setGrade(comparisonGrade)
        setDate('2026-12-18')
      }}>
        {t('Check Class ' + comparisonGrade + ' · 18 Dec 2026',
           'कक्षा ' + comparisonGrade + ' देखें · 18 दिसंबर 2026')}
      </button>
      {import.meta.env.MODE==='sam' && <button onClick={()=>setStaff(true)}>{t('Teacher sign-in','शिक्षक लॉगिन')}</button>}
    </footer>
  </main>
}
createRoot(document.getElementById('root')).render(<App/>)
