// Pertahankan URL yang sudah dipakai HTML, modul, PWA dan tautan lama.
import { readFileSync, writeFileSync, cpSync, existsSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
const out = join(root, 'dist')
mkdirSync(out, {recursive:true})
const paths = new Set()
function publish(folder, dest='') {
  const src = join(root, folder)
  for (const entry of readdirSync(src,{withFileTypes:true})) {
    if (entry.name.startsWith('.')) continue
    const name = join(dest,entry.name)
    if (entry.isDirectory()) {
      publish(join(folder,entry.name),name)
      continue
    }
    if (!entry.isFile() || !/\.(html|css|m?js|mp[34]|webmanifest|jpe?g|png|webp|svg|gif|ico|woff2?)$/i.test(name))
      throw Error('Periksa file publik: '+name)
    if (paths.has(name.toLowerCase())) throw Error('URL ganda: '+name)
    paths.add(name.toLowerCase())
    cpSync(join(src, entry.name), join(out,name))
  }
}
for(const section of readdirSync(join(root,'web'),{withFileTypes:true})){
 if(section.isDirectory() && !section.name.startsWith('.')) publish(join('web',section.name),section.name==='admin'?'admin':'')
}
publish('assets')
for(const file of paths){
 if(!file.endsWith('.html')||file.startsWith('admin')||['monitor.html','nonton.html'].includes(file))continue
 const path=join(out,file)
 const html=readFileSync(path,'utf8')
 writeFileSync(path,html.replace(/<\/head>/i,'<script defer src="/presence.js?v=1"></script></head>'))
}
for (const name of ['index.html','streaming.html','admin/index.html','piko.html','sela.html','nonton.html','config.js']){
 if (!existsSync(join(out,name))) throw Error('Tidak ditemukan: '+name)
}
copyFileSync(join(out,'video/mv-01.mp4'),join(out,'mv-01.mp4'))
console.log('TrishaaDaily siap:', paths.size+1, 'file publik')
