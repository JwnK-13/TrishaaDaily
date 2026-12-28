import {timingSafeEqual} from 'node:crypto'
export default async function pulse(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const secret=process.env.PULSE_KEY||''
 const given=Buffer.from(req.headers.authorization||'')
 const expected=Buffer.from('Bearer '+secret)
 if(req.method!=='GET'||!/^[a-f0-9]{64}$/.test(secret)||given.length!==expected.length||!timingSafeEqual(given,expected))return res.status(401).json({error:'Unauthorized'})
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY
 const start=Date.now()
 try{
 const url=new URL('/rest/v1/td_presence_v1',process.env.SUPABASE_URL)
 url.searchParams.set('select','seen')
 url.searchParams.set('seen','gt.'+new Date(start-45000).toISOString())
 url.searchParams.set('limit','1')
 const r=await fetch(url,{method:'HEAD',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(5000),headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{}),Prefer:'count=exact'}})
 const count=r.headers.get('content-range')?.match(/\/(\d+)$/)
 if(!r.ok||!count)throw Error()
 return res.status(200).json({online:Number(count[1]),dbMs:Date.now()-start})
 }catch{return res.status(503).json({error:'PRESENCE_QUERY_FAILED'})}
}
