// Pertahankan URL yang sudah dipakai HTML, modul, PWA dan tautan lama.
import { rmSync, readFileSync, writeFileSync, cpSync, existsSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
const out = join(root, 'dist')
mkdirSync(out, {recursive:true})
// Dashboard is served only by the protected /api/monitor route.
const privateFiles=new Set(['monitor.html','monitor.js'])
for (const f of privateFiles) rmSync(join(out,f),{force:true})
const paths = new Set()
// Only duplicate detection folds case. Keep the exact path for all reads.
const foldedPaths = new Set()
function publish(folder, dest='') {
  const src = join(root, folder)
  for (const entry of readdirSync(src,{withFileTypes:true})) {
    if (entry.name.startsWith('.')) continue
    // Arsip cadangan tidak boleh disalin ke dist.
    if (entry.isFile() && /\.zip$/i.test(entry.name)) {
      console.warn('Lewati arsip:', join(folder,entry.name))
      continue
    }
    const name = join(dest,entry.name)
    if(privateFiles.has(name.toLowerCase()))continue
    if (entry.isDirectory()) {
      publish(join(folder,entry.name),name)
      continue
    }
    if (!entry.isFile() || !/\.(html|css|m?js|mp[34]|webmanifest|jpe?g|jfif|png|webp|svg|gif|ico|woff2?)$/i.test(name))
      throw Error('Periksa file publik: '+name)
    if (foldedPaths.has(name.toLowerCase())) throw Error('URL ganda: '+name)
    foldedPaths.add(name.toLowerCase())
    paths.add(name)
    cpSync(join(src, entry.name), join(out,name))
  }
}
for(const section of readdirSync(join(root,'web'),{withFileTypes:true})){
 if(section.isDirectory() && !section.name.startsWith('.')) publish(join('web',section.name),section.name==='admin'?'admin':'')
}
if (existsSync(join(root,'assets'))) publish('assets')
else console.warn('Folder assets tidak disertakan dalam arsip sumber; gunakan folder assets produksi milikmu.')
// Only the API uses the full promotion rules. Never send their tables to the player.
const rollPath=join(out,'roll-engine.mjs')
const publicRoll=readFileSync(rollPath,'utf8').replace(/\r\n/g,'\n')
 .replace(/^export const fees=.*$/m,'export const fees=[]')
 .replace(/^export const needs=.*$/m,'export const needs={}')
 // Keep promotion requirements and card-consumption rules exclusively in the API source.
 .replace(/^export function omnyxConsume\(s\)\{[\s\S]*?^\}\n/m,'')
 .replace(/^export function requirements\(s,n\)\{[\s\S]*?^\}\n/m,'')
 // The authoritative game action engine runs only in /api; do not ship its promotion rules.
 .replace(/^export function act\(original,m,now,random,ids,cfg\)\{[\s\S]*$/m,'')
if(!publicRoll.includes('export const fees=[]')||!publicRoll.includes('export const needs={}')||publicRoll.includes('500000000000')||publicRoll.includes('Kartu SS level 20')||publicRoll.includes('export function act(')||publicRoll.includes('export function requirements(')||publicRoll.includes('export function omnyxConsume('))throw Error('Periksa aturan rank publik')
writeFileSync(rollPath,publicRoll)
for(const f of paths){
 if(!f.toLowerCase().endsWith('.html')||f==='index.html')continue
 const path=join(out,f)
 const html=readFileSync(path,'utf8').replace(/chat(-admin)?\.js\?v=\d+/g,'chat$1.js?v=rank3').replace(/\/piko\.mjs(?:\?v=[^\"]*)?"/g,'/piko.mjs?v=pinchat4"').replace(/\/piko\.css(?:\?v=[^\"]*)?"/g,'/piko.css?v=pinchat4"').replace('/profil.js','/profil.js?v=pinchat4')
 if(!/<title/i.test(html))continue
 writeFileSync(path,html.replace(/<title/i,'<link rel="stylesheet" href="/styles-tags.css?v=omnyx1"><script defer src="/avatar-nav.js?v=1"></script><title'))
}
for(const file of paths){
 if(!file.toLowerCase().endsWith('.html')||/^admin[\\/]/.test(file)||privateFiles.has(file))continue
 const path=join(out,file)
 let html=readFileSync(path,'utf8')
 if(file!=='katalog.html'&&!html.includes('/pengumuman.js')&&/<title[ >]/i.test(html)){
  const area=existsSync(join(root,'web','game',file))?'piko':file==='profil.html'?'profil':'extra'
  const config=html.includes('/config.js')?'':'<script defer src="/config.js"></script>'
  html=html.replace(/<title/i,config+'<script defer src="/pengumuman.js?v=uid1" data-area="'+area+'"></script><title')
 }
 writeFileSync(path,html.replace(/<\/head>/i,'<script defer src="/presence.js?v=2"></script></head>'))
}
for (const name of ['index.html','streaming.html','admin/index.html','piko.html','sela.html','nonton.html','config.js']){
 if (!existsSync(join(out,name))) throw Error('Tidak ditemukan: '+name)
}
if (existsSync(join(out,'video/mv-01.mp4'))) copyFileSync(join(out,'video/mv-01.mp4'),join(out,'mv-01.mp4'))


// Ikon untuk semua halaman, termasuk rute bertingkat.
const icons = '<link rel="icon" href="/favicon.ico?v=td1"><link rel="icon" type="image/png" sizes="32x32" href="/td-tab-32.png"><link rel="apple-touch-icon" sizes="180x180" href="/td-touch-180.png">'
for (const file of paths) {
  if (!file.toLowerCase().endsWith('.html')) continue
  const page = join(out, file)
  let markup = readFileSync(page,'utf8')
    .replace(/<link\b[^>]*\brel\s*=\s*["'](?:shortcut )?(?:icon|apple-touch-icon)["'][^>]*>/gi, '')
    .replace(/<head\b[^>]*>/i, head => head + icons)
  if (!markup.includes(icons)) {
    // HTML dengan head implisit, termasuk halaman redirect.
    const start = markup.match(/^\s*(?:<!doctype[^>]*>\s*)?(?:<html\b[^>]*>\s*)?/i)[0].length
    markup = markup.slice(0,start) + icons + markup.slice(start)
  }
  writeFileSync(page, markup)
}

for(const name of ['rimba.html','profil.html','admingame.html','sela.html']){
 const f=join(out,name)
 if(!existsSync(f))continue
 const h=readFileSync(f,'utf8')
 if(name!=='admingame.html'&&h.includes('/piko.mjs'))continue
 const cfg=h.includes('/config.js')?'':'<script defer src="/config.js"></script>'
 writeFileSync(f,h.replace(/<title/i,cfg+'<link rel="stylesheet" href="/ayo-extra.css?v=3"><script defer src="/ayo-extra.js?v=3"></script><title'))
}


import {createHash,randomUUID} from 'node:crypto'
if(existsSync(join(out,'smart-update.js'))){
const inject=(file,from,to)=>{
 const path=join(out,file),text=readFileSync(path,'utf8')
 if(!text.includes(from))throw Error('Bagian panel tidak ditemukan '+file)
 writeFileSync(path,text.replace(from,to))
}
inject('admin/index.html','<button data-tab="feedbackAdmin">','<button data-tab="webUpdate">Update Web</button><button data-tab="feedbackAdmin">')
inject('admin/index.html','<section class="panel stack" id="feedbackAdmin"','<section class="panel stack" id="webUpdate" hidden></section><section class="panel stack" id="feedbackAdmin"')
inject('admin/index.html','<script src="/admin/panel.js?v=93membership">','<script src="/update-panel.js?v=partner45r1"></script><script src="/admin/panel.js?v=partner45r1">')
inject('admin/panel.js',"else if(t==='feedbackAdmin')","else if(t==='webUpdate')await window.tdUpdatePanel($('#webUpdate'),'main',sb);\n else if(t==='feedbackAdmin')")
inject('admingame.html','</head>','<script src="/update-panel.js?v=partner45r1"></script></head>')
if(!readFileSync(join(out,'katalog.html'),'utf8').includes('/config.js'))inject('katalog.html','</head>','<script defer src="/config.js"></script></head>')
const areaOf=f=>['game','oshitalk'].some(d=>existsSync(join(root,'web',d,f)))?'piko':'main'
const hashes={main:createHash('sha256'),piko:createHash('sha256')}
for(const f of [...paths].sort()){
 if(!/\.(css|html|m?js|webmanifest|svg|ico|png|webp|jpe?g|gif|woff2?)$/i.test(f))continue
 const isShared=existsSync(join(root,'web','bersama',f))||['profil.js','profil.html','feedback.js','replay-feedback.css'].includes(f)
 const zone=areaOf(f)==='piko'||/^cards[\\/]/.test(f)?'piko':'main'
 for(const target of isShared?['main','piko']:[zone])hashes[target].update(f).update(readFileSync(join(out,f)))
}
for(const f of readdirSync(join(root,'api')).sort())if(/\.m?js$/.test(f))hashes[f==='piko.mjs'?'piko':'main'].update(readFileSync(join(root,'api',f)))
const zones=Object.fromEntries(Object.entries(hashes).map(([k,h])=>[k,h.digest('hex').slice(0,20)]))
const digest=createHash('sha256'),styles=createHash('sha256')
const release=process.env.VERCEL_DEPLOYMENT_ID||process.env.VERCEL_GIT_COMMIT_SHA||randomUUID()
for(const f of [...paths].sort()){
 if(!/\.(css|html|m?js)$/i.test(f)) continue
 const hash=f.toLowerCase().endsWith('.css')?styles:digest
 hash.update(f).update(readFileSync(join(out,f)))
}
for(const f of readdirSync(join(root,'api')).sort())if(/\.m?js$/.test(f))digest.update(readFileSync(join(root,'api',f)))
digest.update(readFileSync(fileURLToPath(import.meta.url)))
const version={zones,id:release,code:digest.digest('hex').slice(0,20),css:styles.digest('hex').slice(0,20)}
writeFileSync(join(out,'td-release.json'),JSON.stringify(version))
for(const f of paths){
 if(!f.toLowerCase().endsWith('.html'))continue
 const p=join(out,f)
 const update='<script defer src="/smart-update.js?v='+version.code+'" data-zone="'+areaOf(f)+'" data-main="'+zones.main+'" data-piko="'+zones.piko+'" data-release="'+release+'" data-code="'+version.code+'" data-css="'+version.css+'"></script>'
 const page=readFileSync(p,'utf8')
 const result=page.replace(/<link rel="icon" href="\/favicon.ico\?v=td1">/,s=>s+update)
 if(!result.includes(update))throw Error('Updater tidak terpasang pada '+f)
 writeFileSync(p,result.replaceAll('pinchat4',version.code))
}


}
// Pilihan feedback dan tautan saluran juga tersedia sebelum login ke Piko.
for(const name of ['piko.html','admin/index.html']){
 const file=join(out,name)
 let page=readFileSync(file,'utf8').replace('/feedback.js?v=71','/feedback.js?v=public5')
 if(name==='piko.html')page=page.replace('<main id="main">','<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;padding:8px 12px 16px"><a class="muted" style="padding:9px 18px;border-radius:24px;background:var(--paper)" href="/feedback-piko">✎ Feedback Piko</a><a class="muted" style="padding:9px 18px;border-radius:24px;background:var(--paper)" href="/#saluran">Saluran ↗</a></div><main id="main">')
 writeFileSync(file,page)
}
console.log('TrishaaDaily siap:', paths.size+1, 'file publik')
