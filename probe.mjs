import { chromium } from 'playwright';
const b = await chromium.launch({ headless: false, channel: 'chrome', args: ['--disable-blink-features=AutomationControlled'] });
const ctx = await b.newContext({ locale: 'en-US', viewport: { width: 1366, height: 900 } });
const p = await ctx.newPage();
await p.goto('https://github.com/signup', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e=>console.log('goto err', e.message));
await p.waitForTimeout(12000);
for (const c of await ctx.cookies()) console.log('COOKIE', c.name, c.domain, (c.value||'').slice(0,80));
// in-page fetch (browser fingerprint + datadome cookie)
const r1 = await p.evaluate(async () => {
  try { const r = await fetch('/signup/api/leaderboard?limit=10', { headers: { accept: 'application/json' } });
    return { status: r.status, dd: r.headers.get('x-datadome'), ct: r.headers.get('content-type'), body: (await r.text()).slice(0, 800) }; }
  catch (e) { return { err: String(e) }; }
});
console.log('PAGEFETCH_LB', JSON.stringify(r1));
const r2 = await p.evaluate(async () => {
  try { const r = await fetch('/signup/api/start-session', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: '{}' });
    return { status: r.status, dd: r.headers.get('x-datadome'), ct: r.headers.get('content-type'), body: (await r.text()).slice(0, 600) }; }
  catch (e) { return { err: String(e) }; }
});
console.log('PAGEFETCH_SS', JSON.stringify(r2));
// navigation to API path
await p.goto('https://github.com/signup/api/leaderboard?limit=10', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e=>console.log('nav err', e.message));
await p.waitForTimeout(5000);
console.log('NAV', p.url(), (await p.content()).slice(0, 600).replace(/\n/g,' '));
await b.close();
