// site-sync.js - taruh di folder bot (D:\jkt48bot). Mengirim data X + status live ke website.
import fs from 'fs';
const C = JSON.parse(fs.readFileSync(new URL('./site-sync.config.json', import.meta.url), 'utf8'));
// config: { "sbUrl":"https://xxx.supabase.co", "serviceKey":"SERVICE_ROLE_KEY", "handle":"JTrisha_JKT48", "rsshub":"http://localhost:1200" }
const H = { apikey: C.serviceKey, Authorization: 'Bearer ' + C.serviceKey, 'Content-Type': 'application/json' };
const sb = (path, method, body, extra = {}) =>
  fetch(`${C.sbUrl}/rest/v1/${path}`, { method, headers: { ...H, ...extra }, body: body && JSON.stringify(body) });

export async function syncTweets() {
  try {
    const r = await fetch(`${C.rsshub}/twitter/user/${C.handle}?format=json&limit=12`);
    const items = ((await r.json()).items || []).slice(0, 6);
    for (const it of items) {
      const id = /status\/(\d+)/.exec(it.url || '')?.[1];
      if (!id) continue;
      let likes, replies, reposts;
      try { // hitungan interaksi: best-effort dari endpoint publik X
        const s = await (await fetch(`https://cdn.syndication.twimg.com/tweet-result?id=${id}&token=a`)).json();
        likes = s.favorite_count; replies = s.conversation_count; reposts = s.retweet_count;
      } catch {}
      const text = (it.title || it.content_text || '').replace(/<[^>]+>/g, '').trim().slice(0, 280);
      await sb('tweets?on_conflict=id', 'POST',
        { id, text, url: it.url, created_at: it.date_published, likes, replies, reposts, updated_at: new Date().toISOString() },
        { Prefer: 'resolution=merge-duplicates' });
    }
    console.log('[site-sync] tweet ok', items.length);
  } catch (e) { console.log('[site-sync] tweet gagal:', e.message); }
}

let last = null;
export async function siteLive(isLive, url, title) { // panggil dari pollIDN
  if (last === isLive) return;
  last = isLive;
  try {
    await sb('live_status?id=eq.1', 'PATCH', { is_live: isLive, url: url || null, title: title || null, updated_at: new Date().toISOString() });
    console.log('[site-sync] live =', isLive);
  } catch (e) { console.log('[site-sync] live gagal:', e.message); }
}

syncTweets();
setInterval(syncTweets, 15 * 60 * 1000);
