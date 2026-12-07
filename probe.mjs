import { chromium } from 'playwright';
const b = await chromium.launch({ headless: false });
const ctx = await b.newContext({ locale: 'en-US', viewport: { width: 1366, height: 900 } });
const p = await ctx.newPage();
await p.goto('https://github.com/signup', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e=>console.log('goto err', e.message));
for (let i=0;i<8;i++){
  await p.waitForTimeout(4000);
  let t='';
  for (const fr of p.frames()) { try { t += ' || ' + (await fr.evaluate(()=>document.body?document.body.innerText.slice(0,400):'')); } catch(e){} }
  console.log('t'+i, p.url(), 'title=', (await p.title()).slice(0,80));
  console.log('TXT'+t.replace(/\n/g,' ').slice(0,900));
  if (!/enable JS|blocked|temporarily restricted|captcha/i.test(t)) break;
}
await p.waitForTimeout(3000);
console.log('COOKIES', (await ctx.cookies()).map(c=>c.name+'@'+c.domain).join(','));
const r = await ctx.request.get('https://github.com/signup/api/leaderboard?limit=10', { headers: { accept: 'application/json', referer: 'https://github.com/signup' } });
const h = await r.allHeaders();
console.log('LB', r.status(), JSON.stringify(Object.fromEntries(Object.entries(h).filter(([k])=>/datadome|content-type|x-github-edge|x-cache/.test(k)))));
console.log('LBBODY', (await r.text()).slice(0,1500));
const r2 = await ctx.request.post('https://github.com/signup/api/start-session', { data: {}, headers: { 'content-type': 'application/json', accept: 'application/json', referer: 'https://github.com/signup' } });
const h2 = await r2.allHeaders();
console.log('SS', r2.status(), JSON.stringify(Object.fromEntries(Object.entries(h2).filter(([k])=>/datadome|content-type|x-github-edge/.test(k)))));
console.log('SSBODY', (await r2.text()).slice(0,600));
await p.screenshot({ path: 'signup.png' }).catch(()=>{});
await b.close();
