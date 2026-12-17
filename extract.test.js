import test from 'node:test'
import assert from 'node:assert/strict'
import {extract,parseDraft} from './backend/extract.mjs'
import {teacher} from './backend/teacher.mjs'

test('uncertain fields remain empty, model cannot choose school or publish',()=>{
  const raw = {first:9,last:2,school:'other',review:'published',date:'2026-02-31',action:'unknown',time:'27:12',english:'Read me'}
  assert.deepEqual(parseDraft(JSON.stringify(raw)),{english:'Read me'})
})
test('extract sends JPEG and returns only proposed fields',async()=>{
  const sample={id:'W06',date:'2026-12-20',first:2,last:6,action:'timing',time:'11:00',english:'Eleven',hindi:'ग्यारह'}
  const runtime={send:async command=>{
    assert.equal(command.input.messages[0].content[0].image.format,'jpeg')
    return {output:{message:{content:[{text:JSON.stringify(sample)}]}}}
  }}
  assert.deepEqual(await extract('data:image/jpeg;base64,/9j/',runtime),{draft:sample})
})
test('invalid file and unauthenticated extraction blocked',async()=>{
  assert.ok((await extract('data:text/plain;base64,YQ==')).error)
  const result=await teacher({body:'{"step":"extract"}'},null,{AWS_SAM_LOCAL:'true',LOCAL_DB_URL:'local',TEACHER_KEY:'test'})
  assert.equal(result.statusCode,403)
})
