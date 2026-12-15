import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {readReport} from '../template/src/admin/report.ts'
import {fields,link} from '../modules/commerce/src/commerce/providers/http.ts'

test('no analytics network access or payment attribution', async () => {
  let calls = 0
  await readReport({A7S_DOMAIN:'example.com',A7S_SITE_ID:'example',A7S_STATS_API_KEY:'fixture'},7,()=>{calls++})
  assert.equal(calls,0)
  const m = fields({id:'o', proof:'p', a7sVisitorId:'a'.repeat(32)})
  assert.deepEqual(m,{starter_order:'o',starter_proof:'p'})
  assert.deepEqual(link(m),{id:'o',proof:'p'})
})
test('generated product excludes tracker even when explicitly requested',()=>{
  const tmp = mkdtempSync(join(tmpdir(),'builder-privacy-'))
  try {
    const dir=join(tmp,'sample')
    execFileSync(process.execPath,['scripts/create.mjs','--target',dir,'--preset','launch-assistant','--add','commerce','--add','a7s'])
    assert.ok(!existsSync(join(dir,'src/features/installed/a7s.ts')))
    for(const path of ['src/analytics.ts','src/admin/report.ts','src/server.ts','src/commerce/providers/stripe.ts','src/commerce/providers/http.ts','src/routes/account.tsx']){
      assert.doesNotMatch(readFileSync(join(dir,path),'utf8'), /https?:\/\/(?:[\w.-]+\.)?a7s\.ai|a7s_visitor_id|sendBeacon|window\.a7s/i)
    }
  } finally {rmSync(tmp,{recursive:true,force:true})}
})
