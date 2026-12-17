import {createHash} from 'node:crypto'
import {resolve} from './index.mjs'

function reply(statusCode,data) {
  return {statusCode,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'},body:JSON.stringify(data)}
}

function validDate(value) {
  return typeof value === 'string' && /^20[23][0-9]-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value)
}

function normalize(fields) {
  const {first,last,date,action,time,id,replaces,text} = fields ?? {}
  if (!Number.isInteger(first) || !Number.isInteger(last) || first<1 || last>12 || first>last) return
  if (!validDate(date) || !['closed','timing'].includes(action)) return
  if (action==='timing' && (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) return
  if (typeof id !== 'string' || !/^[A-Z][A-Z0-9-]{1,19}$/.test(id)) return
  if (!Array.isArray(text) || text.length!==2 || !text.every(s=>typeof s==='string' && s.trim() && s.length<=500)) return
  const notice = {school:'pine',id,first,last,start:date,end:date,action,text:text.map(s=>s.trim()),review:'published'}
  if (action==='timing') notice.time=time
  if (replaces) notice.replaces=replaces
  return notice
}

function describe(result) {
  if (result.status==='timing') return result.time + ' IST'
  return {unknown:'No notice',closed:'Cancelled',conflict:'Conflicting notices'}[result.status]
}

export async function teacher(event, store, env=process.env) {
  const deny = (reason, message) => {
    console.warn('Staff access denied:', reason)
    return reply(403,{error:message})
  }
  if (env.AWS_SAM_LOCAL?.toLowerCase() !== 'true') {
    return deny('SAM_LOCAL_REQUIRED','Teacher mode requires local SAM.')
  }
  if (!env.LOCAL_DB_URL || !env.TEACHER_KEY) {
    return deny('SETTINGS_MISSING','Start SAM with node teacher-start.mjs to load teacher settings.')
  }
  const auth = Object.entries(event.headers ?? {}).find(([name])=>name.toLowerCase()==='authorization')
  const token = auth?.[1]?.trim().match(/^Bearer +([^ ]+)$/i)?.[1]
  if (!token) return deny('HEADER_MISSING','The teacher code did not reach the server. Refresh and sign in again.')
  if (token !== env.TEACHER_KEY) {
    return deny('CODE_MISMATCH','Code mismatch. Copy only the code from the current SAM terminal.')
  }
  let request
  try { request = JSON.parse(event.body) }
  catch { return reply(400,{error:'Invalid request.'}) }
  if (request?.step==='login') return reply(200,{school:'pine'})
  if (request?.step==='extract') {
    try {
      const {extract} = await import('./extract.mjs')
      const data = await extract(request.image)
      return reply(data.error ? 400 : 200,data)
    } catch (error) {
      console.error('Extraction failed',error.name)
      return reply(502,{error:'Extraction failed. Check AWS access and the SAM log, or enter details manually.'})
    }
  }
  const notice = normalize(request?.notice)
  if (!notice || !['preview','publish'].includes(request.step)) {
    return reply(400,{error:'Check the reference, dates, class range and both notice texts.'})
  }
  try {
    const revision = await store.revision()
    const records = await store.readPublished('pine')
    if (records.some(n=>n.id===notice.id)) return reply(409,{error:'Reference already published.'})
    if (notice.replaces) {
      const original = records.find(n=>n.id===notice.replaces)
      if (!original || original.replaces || original.first>notice.first || original.last<notice.last ||
          original.start>notice.start || original.end<notice.end) {
        return reply(400,{error:'Choose an original notice covering the whole class range and date.'})
      }
    }
    const proposed = [...records,notice]
    const rows = []
    for (let grade=notice.first;grade<=notice.last;grade++) {
      const before = resolve(records,'pine',grade,notice.start)
      const after = resolve(proposed,'pine',grade,notice.start)
      if (after.status==='conflict') return reply(409,{error:'Conflict in Class '+grade+'. Check the amendment reference.'})
      rows.push({grade,before:describe(before),after:describe(after)})
    }
    const digest = createHash('sha256').update(JSON.stringify([revision,notice,rows])).digest('hex')
    if (request.step==='preview') return reply(200,{rows,digest})
    if (request.digest!==digest) return reply(409,{error:'Preview the latest changes again.'})
    await store.publish(notice,revision)
    return reply(201,{id:notice.id})
  } catch (error) {
    if (error.name==='TransactionCanceledException') return reply(409,{error:'Check for a duplicate reference or a recent change, then preview again.'})
    console.error('Teacher operation failed',error.name)
    return reply(503,{error:'Database unavailable. Check the notice before retrying.'})
  }
}
