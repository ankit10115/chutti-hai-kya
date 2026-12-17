const timing = {
  school: 'pine', id: 'W01', first: 1, last: 12,
  start: '2026-12-17', end: '2026-12-19', review: 'published',
  action: 'timing', time: '10:00',
  text: ['Classes 1–12 start at 10 AM from 17 to 19 December due to winter fog.',
    'कोहरे के कारण 17 से 19 दिसंबर तक कक्षा 1 से 12 की पढ़ाई सुबह 10 बजे शुरू होगी।']
}
export const notices = [
  timing,
  {
    school: 'pine', id: 'W02', first: 1, last: 8,
    start: '2026-12-18', end: '2026-12-18', review: 'published',
    action: 'closed', replaces: 'W01',
    text: ['Due to the cold wave, regular classes 1–8 are cancelled on 18 December. This amends W01 for those classes on that date only.',
      'शीतलहर के कारण 18 दिसंबर को कक्षा 1 से 8 की नियमित कक्षाएँ रद्द हैं। इन कक्षाओं के लिए केवल इसी दिन W01 में बदलाव किया गया है।']
  },
  {...timing, id:'W04', review:'draft', time:'12:00'}
]

// One-level, staff-reviewed amendments. Only matching records can override a notice.
export function resolve(records, school, grade, date) {
  const matching = records.filter(n => n.review === 'published' && n.school === school &&
    n.first <= grade && grade <= n.last && n.start <= date && date <= n.end)
  const replaced = new Set(matching.map(n => n.replaces).filter(Boolean))
  const sources = matching.filter(n => !replaced.has(n.id))
  const previous = matching.filter(n => replaced.has(n.id))
  if (!matching.length) return {status:'unknown', sources, previous}
  const decisions = new Set(sources.map(n => n.action + '/' + (n.time ?? '')))
  if (decisions.size !== 1) return {status:'conflict', sources, previous}
  return {status:sources[0].action, time:sources[0].time, sources, previous}
}

export async function handler(event) {
  if (event.httpMethod === 'POST' && event.path === '/staff') {
    const {teacher} = await import('./teacher.mjs')
    return teacher(event, await import('./store.mjs'))
  }
  const {school, grade, date} = event.queryStringParameters ?? {}
  const day = new Date(date + 'T00:00:00Z')
  const valid = school === 'pine' && /^([1-9]|1[012])$/.test(grade) &&
    Number.isFinite(day.valueOf()) && day.toISOString().slice(0,10) === date
  const headers = {'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store'}
  if (!valid) return {statusCode:400, headers, body:JSON.stringify({error:'Invalid query'})}
  let records = notices
  if (process.env.NOTICE_TABLE) {
    try {
      const {readPublished} = await import('./store.mjs')
      records = await readPublished(school)
      headers['X-Notice-Source'] = 'dynamodb'
    } catch (error) {
      console.error('Notice lookup failed', error.name)
      return {statusCode:503, headers, body:JSON.stringify({error:'Notice database unavailable'})}
    }
  }
  return {statusCode:200, headers, body:JSON.stringify(resolve(records, school, Number(grade), date))}
}
