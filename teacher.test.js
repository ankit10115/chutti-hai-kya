import {test} from 'node:test'
import assert from 'node:assert/strict'
import {teacher} from './backend/teacher.mjs'
import {notices,resolve} from './backend/index.mjs'

const notice = {first:1,last:8,id:'W05',date:'2026-12-19',action:'closed',replaces:'W01',text:['Closed','बंद']}
const env = {AWS_SAM_LOCAL:'true',LOCAL_DB_URL:'local',TEACHER_KEY:'test'}
function fixture() {
  const records = [...notices]
  const store = {
    revision:async()=>records.length,
    readPublished:async()=>records.filter(n=>n.review==='published'),
    publish:async n=>records.push(n)
  }
  const request = (step,fields=notice,digest)=>teacher({
    headers:{Authorization:'Bearer test'},body:JSON.stringify({step,notice:fields,digest})
  },store,env)
  return {records,request}
}
test('unauthorized and non-local requests denied',async()=>{
  assert.equal((await teacher({},null,env)).statusCode,403)
  assert.equal((await teacher({headers:{Authorization:'Bearer test'}},null,{...env,AWS_SAM_LOCAL:'false'})).statusCode,403)
})
test('preview and publish preserve other grades and dates',async()=>{
  const {records,request}=fixture()
  const {digest,rows}=JSON.parse((await request('preview')).body)
  assert.equal(rows.length,8)
  assert.equal(resolve(records,'pine',5,notice.date).status,'timing')
  assert.equal((await request('publish',notice,digest)).statusCode,201)
  assert.equal(resolve(records,'pine',5,notice.date).status,'closed')
  assert.equal(resolve(records,'pine',9,notice.date).status,'timing')
  assert.equal(resolve(records,'pine',5,'2026-12-17').status,'timing')
  assert.equal((await request('publish',notice,digest)).statusCode,409)
})
test('changed, invalid, conflicting and stale requests rejected',async()=>{
  const {records,request}=fixture()
  const {digest}=JSON.parse((await request('preview')).body)
  assert.equal((await request('publish',{...notice,last:7},digest)).statusCode,409)
  assert.equal((await request('preview',{...notice,date:'2026-02-30'})).statusCode,400)
  assert.equal((await request('preview',{...notice,replaces:''})).statusCode,409)
  records.push({...notices[0],id:'W99'})
  assert.equal((await request('publish',notice,digest)).statusCode,409)
})

test('login accepts case-insensitive HTTP names and SAM flag but exact credentials',async()=>{
  const event = {headers:{AUTHORIZATION:'bearer test'},body:JSON.stringify({step:'login'})}
  assert.equal((await teacher(event,null,{...env,AWS_SAM_LOCAL:'True'})).statusCode,200)
  assert.equal((await teacher(event,null,{...env,TEACHER_KEY:'TEST'})).statusCode,403)
  assert.equal((await teacher(event,null,{...env,LOCAL_DB_URL:''})).statusCode,403)
})
