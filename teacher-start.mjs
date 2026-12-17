import {randomBytes} from 'node:crypto'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'

const settings = JSON.parse(readFileSync('local-db.json','utf8'))
const directory = mkdtempSync(join(tmpdir(),'chutti-'))
const file = join(directory,'local.json')
const key = randomBytes(18).toString('base64url')
settings.SchoolStatus.TEACHER_KEY = key
try {
  writeFileSync(file,JSON.stringify(settings),{mode:0o600})
  console.log('Local teacher code (keep private):',key)
  const run = process.platform === 'win32'
    ? spawnSync('powershell.exe',['-NoProfile','-Command','sam local start-api --env-vars $env:CHUTTI_SETTINGS'],{
        stdio:'inherit',env:{...process.env,CHUTTI_SETTINGS:file}
      })
    : spawnSync('sam',['local','start-api','--env-vars',file],{stdio:'inherit'})
  if (run.error) throw run.error
  process.exitCode = run.status ?? 1
} finally {
  rmSync(directory,{recursive:true,force:true})
}
