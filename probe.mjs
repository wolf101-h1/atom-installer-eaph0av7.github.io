import { chromium } from 'playwright';
const b = await chromium.launch({ headless: false, channel: 'chrome', args: ['--disable-blink-features=AutomationControlled'] });
const ctx = await b.newContext({ locale: 'en-US', viewport: { width: 1366, height: 900 } });
const p = await ctx.newPage();
await p.goto('https://github.com/signup', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e=>console.log('goto err', e.message));
await p.waitForTimeout(6000);
// get interstitial url via in-page fetch
const j = await p.evaluate(async () => { const r = await fetch('/signup/api/leaderboard?limit=10', { headers: { accept: 'application/json' } }); return { s: r.status, t: (await r.text()).slice(0, 3000) }; });
console.log('FETCH', j.s, j.t.slice(0, 300));
let url; try { url = JSON.parse(j.t).url; } catch(e) {}
if (url) {
  console.log('INT_URL', url.slice(0, 200));
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e=>console.log('int nav err', e.message));
  await p.waitForTimeout(5000);
  console.log('INT_URL_NOW', p.url().slice(0, 160));
  const html = await p.evaluate(()=>document.documentElement.outerHTML).catch(()=>'');
  console.log('INT_HTML', html.replace(/\s+/g,' ').slice(0, 6000));
  const els = await p.evaluate(()=>Array.from(document.querySelectorAll('input,button,div[class],iframe,a')).map(e=>({t:e.tagName,id:e.id,c:(e.className||'').toString().slice(0,70),h:e.offsetHeight,txt:(e.innerText||'').slice(0,40)})));
  console.log('INT_ELS', JSON.stringify(els).slice(0, 4000));
  for (const sel of ['div[data-dd-captcha-human-container]','div[data-dd-captcha-human]','[data-dd-captcha-container]','input[type=checkbox]','[role=checkbox]','iframe','.captcha__human__container']) {
    try { await p.locator(sel).first().click({ timeout: 2000 }); console.log('clicked', sel); } catch(e) { }
  }
  await p.waitForTimeout(6000);
  console.log('INT_AFTER', p.url().slice(0, 160), (await p.evaluate(()=>document.body.innerText)).replace(/\s+/g,' ').slice(0, 400));
  for (const c of await ctx.cookies()) if (c.name==='datadome') console.log('DD_COOKIE', c.value.slice(0,100));
}
// now try github.com again in same context
await p.goto('https://github.com/signup', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e=>console.log('nav2 err', e.message));
await p.waitForTimeout(5000);
const t2 = (await p.evaluate(()=>document.body.innerText)).replace(/\s+/g,' ').slice(0, 300);
console.log('SIGNUP2', p.url().slice(0,80), '|', t2);
const r1 = await p.evaluate(async () => { try { const r = await fetch('/signup/api/leaderboard?limit=10', { headers: { accept: 'application/json' } }); return { s: r.status, dd: r.headers.get('x-datadome'), body: (await r.text()).slice(0, 1200) }; } catch(e){ return { e: String(e) }; } });
console.log('LB2', JSON.stringify(r1));
const r2 = await p.evaluate(async () => { try { const r = await fetch('/signup/api/start-session', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: '{}' }); return { s: r.status, dd: r.headers.get('x-datadome'), body: (await r.text()).slice(0, 600) }; } catch(e){ return { e: String(e) }; } });
console.log('SS2', JSON.stringify(r2));
await b.close();
