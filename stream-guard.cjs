const fs=require('node:fs'),cp=require('node:child_process')
const f='api/stream.mjs'
let code=fs.readFileSync(f,'utf8')
if(code.includes('tdStreamDiagnostic')){console.log('Sudah terpasang');process.exit(0)}
const sig='export default async function handler(req,res){'
if(!code.includes(sig)||!code.includes("base+'/auth/v1/user'")||!code.includes('await run(req,res)'))throw Error('Versi berbeda. File tidak diubah.')
code=code.replace(/\bawait fetch\(/g,'await tdBoundedFetch(').replace(sig,'async function tdOriginalHandler(req,res){')
code+=`
import {AsyncLocalStorage as TDStore} from 'node:async_hooks'
const tdStreamDiagnostic=new TDStore()
const tdActions=new Set('admin.profiles admin.membership.list admin.partnerShows admin.stage admin.stats visit login logout register profile.get profile.save me channel download events watch chat.fetch chat.send popup.read admin.list admin.chat.list'.split(' '))
async function tdBoundedFetch(url,opts={}){
 const state=tdStreamDiagnostic.getStore()
 const path=new URL(url).pathname
 const kind=path.startsWith('/auth/')?'auth':path.startsWith('/rest/v1/rpc/td_monitor_v1')?'monitor':path.startsWith('/rest/')?'database':path.startsWith('/storage/')?'storage':path.startsWith('/realtime/')?'broadcast':'external'
 const start=Date.now()
 if(state)state.last=kind
 try{
  const r=await fetch(url,{...opts,signal:opts.signal??AbortSignal.timeout(kind==='auth'?8000:15000)})
  if(state&&(r.status>=500||r.status===429||Date.now()-start>4000))state.issue={kind,status:r.status,ms:Date.now()-start}
  return r
 }catch(e){
  if(state)state.issue={kind,reason:e.name==='TimeoutError'||e.name==='AbortError'?'timeout':'network',ms:Date.now()-start}
  throw e
 }
}
export default async function handler(req,res){
 const a=req.body?.action??req.query?.action
 const state={action:tdActions.has(a)?a:'other',last:'start'}
 return tdStreamDiagnostic.run(state,async()=>{
  const start=Date.now()
  const late=setTimeout(()=>console.warn('[TD-stream] pending',JSON.stringify(state)),12000)
  late.unref?.()
  try{
   await tdOriginalHandler(req,res)
   if(!res.headersSent&&!res.writableEnded&&!res.statusCode?.toString().startsWith('3')&&typeof res.headersSent==='boolean'){
    res.status(503).json({error:'Respons layanan belum tersedia.'})
   }
  }finally{
   clearTimeout(late)
   const ms=Date.now()-start
   if(state.issue||ms>4000||res.statusCode>=500)console.warn('[TD-stream]',JSON.stringify({...state,ms,status:res.statusCode}))
  }
 })
}
`
const chk=cp.spawnSync(process.execPath,['--input-type=module','--check'],{input:code,encoding:'utf8'})
if(chk.status!==0)throw Error(chk.stderr||'Gagal cek sintaks')
fs.writeFileSync(f,code)
console.log('Selesai. Periksa diff api/stream.mjs sebelum commit.')
