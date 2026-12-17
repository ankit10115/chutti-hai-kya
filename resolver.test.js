import test from 'node:test'
import assert from 'node:assert/strict'
import {handler, notices, resolve} from './backend/index.mjs'

for (const [day, grade, status] of [[17,5,'timing'],[18,5,'closed'],[18,8,'closed'],[18,9,'timing'],[19,5,'timing'],[20,5,'unknown']]) {
  test('Dec '+day+' class '+grade, () => {
    const result = resolve(notices,'pine',grade,'2026-12-'+day)
    assert.equal(result.status,status)
    if (status === 'timing') assert.equal(result.time,'10:00')
  })
}
test('draft and other schools excluded',()=>{
  assert.equal(resolve(notices,'other',5,'2026-12-18').status,'unknown')
  assert.deepEqual(resolve(notices,'pine',5,'2026-12-18').sources.map(n=>n.id),['W02'])
})
test('conflicting published instruction',()=>{
  const extra = {...notices[0],id:'W03',time:'11:00'}
  assert.equal(resolve([...notices,extra],'pine',5,'2026-12-18').status,'conflict')
})
test('invalid dates rejected',async()=>{
  const res = await handler({queryStringParameters:{school:'pine',grade:'5',date:'2026-02-31'}})
  assert.equal(res.statusCode,400)
})
