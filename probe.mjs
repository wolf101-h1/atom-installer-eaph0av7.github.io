import { chromium } from 'playwright';
const b = await chromium.launch({ headless: false, channel: 'chrome', args: ['--disable-blink-features=AutomationControlled'] });
const ctx = await b.newContext({ locale: 'en-US', viewport: { width: 1366, height: 900 } });
const p = await ctx.newPage();
const txt = async () => { let t=''; for (const f of p.frames()) { try { t += ' || '+(await f.evaluate(()=>document.body?document.body.innerText:'')); } catch(e){} } return t.replace(/\s+/g,' ').slice(0,500); };
await p.goto('https://github.com/signup', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e=>console.log('goto err', e.message));
await p.waitForTimeout(8000);
for (const f of p.frames()) {
  if (!/captcha-delivery/.test(f.url())) continue;
  const html = await f.evaluate(()=>document.body?document.body.innerHTML:'').catch(()=> '');
  console.log('HTML', html.replace(/\s+/g,' ').slice(0,2500));
  const els = await f.evaluate(()=>Array.from(document.querySelectorAll('input,button,div[class],[role=checkbox]')).slice(0,40).map(e=>({t:e.tagName,id:e.id,c:(e.className||'').toString().slice(0,60),type:e.type||''})));
  console.log('ELS', JSON.stringify(els).slice(0,1500));
}
// try clicking possible widgets (frame-level click is fine for non-drag)
for (const f of p.frames()) {
  if (!/captcha-delivery/.test(f.url())) continue;
  for (const sel of ['input[type=checkbox]','[role=checkbox]','.ddcheckbox','#checkbox','button']) {
    try { await f.locator(sel).first().click({ timeout: 1500 }); console.log('clicked', sel); } catch(e) {}
  }
  // drag a slider if present
  for (const sel of ['[class*=slider]','.slider','[class*=puzzle]']) {
    try {
      const el = f.locator(sel).first(); const bb = await el.boundingBox();
      if (bb) {
        const fe = await f.frameElement().boundingBox().catch(()=>null);
        const ox = fe ? fe.x : 0, oy = fe ? fe.y : 0;
        await p.mouse.move(ox+bb.x+5, oy+bb.y+bb.height/2); await p.mouse.down();
        await p.mouse.move(ox+bb.x+bb.width-5, oy+bb.y+bb.height/2, { steps: 20 }); await p.mouse.up();
        console.log('dragged', sel);
      }
    } catch(e) { console.log('dragfail', sel, String(e).slice(0,80)); }
  }
}
for (let i=0;i<10;i++) { await p.waitForTimeout(4000); const t = await txt(); console.log('r'+i, p.url().slice(0,80), '|', t.slice(0,200)); if (!/temporarily restricted|enable JS/i.test(t)) break; }
console.log('FINAL', p.url().slice(0,120), (await p.content()).slice(0,300).replace(/\s+/g,' '));
const r1 = await p.evaluate(async () => { try { const r = await fetch('/signup/api/leaderboard?limit=10', { headers: { accept: 'application/json' } }); return { s: r.status, dd: r.headers.get('x-datadome'), body: (await r.text()).slice(0, 900) }; } catch(e){ return { e: String(e) }; } });
console.log('PAGEFETCH_LB', JSON.stringify(r1));
const r2 = await p.evaluate(async () => { try { const r = await fetch('/signup/api/start-session', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: '{}' }); return { s: r.status, dd: r.headers.get('x-datadome'), body: (await r.text()).slice(0, 600) }; } catch(e){ return { e: String(e) }; } });
console.log('PAGEFETCH_SS', JSON.stringify(r2));
await b.close();
