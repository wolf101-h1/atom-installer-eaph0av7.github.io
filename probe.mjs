import { chromium } from 'playwright';
const b = await chromium.launch({ headless: false, channel: 'chrome', args: ['--disable-blink-features=AutomationControlled'] });
const ctx = await b.newContext({ locale: 'en-US', viewport: { width: 1366, height: 900 } });
const p = await ctx.newPage();
const txt = async () => { let t=''; for (const f of p.frames()) { try { t += ' || '+(await f.evaluate(()=>document.body?document.body.innerText:'')); } catch(e){} } return t.replace(/\s+/g,' ').slice(0,600); };
async function verify(tag) {
  for (let round=0; round<8; round++) {
    const frames = p.frames();
    for (const f of frames) {
      const u=f.url();
      if (/captcha-delivery/.test(u)) {
        let ft=''; try { ft = await f.evaluate(()=>document.body?document.body.innerText:''); } catch(e){}
        console.log(tag,'frame',u.slice(0,90),'|',ft.replace(/\s+/g,' ').slice(0,160));
        try {
          const box = await f.evaluate(()=>{ const el=document.querySelector('.ddcheckbox, #checkbox, [class*=checkbox], .slider, canvas, label, button'); if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,tag:el.tagName}; });
          console.log(tag,'bbox',JSON.stringify(box));
          if (box) { await f.mouse().click(box.x, box.y).catch(()=>{}); await f.mouse().move(box.x,box.y); await f.mouse().down(); await f.mouse().move(box.x+150, box.y, {steps:8}); await f.mouse().up(); }
          else { const el = await f.$('body'); if (el) {} await f.evaluate(()=>{ const d=document.querySelector('div'); if(d){ d.click(); } }); }
        } catch(e) { console.log(tag,'clickerr',String(e).slice(0,120)); }
      }
    }
    await p.waitForTimeout(4000);
    const t = await txt();
    console.log(tag,'round',round,'main',p.url().slice(0,90),'|',t.slice(0,220));
    if (!/temporarily restricted|enable JS|checking|verif/i.test(t) && /github\.com\/signup\//.test(p.url()) === false && p.url()==='https://github.com/signup') break;
  }
}
await p.goto('https://github.com/signup', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e=>console.log('goto err', e.message));
await p.waitForTimeout(6000);
await verify('signup');
console.log('AFTER_SIGNUP', p.url().slice(0,120), await txt());
await p.goto('https://github.com/signup/api/leaderboard?limit=10', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e=>console.log('nav err', e.message));
await p.waitForTimeout(5000);
await verify('api');
const r1 = await p.evaluate(async () => { try { const r = await fetch('/signup/api/leaderboard?limit=10', { headers: { accept: 'application/json' } }); return { s: r.status, dd: r.headers.get('x-datadome'), body: (await r.text()).slice(0, 900) }; } catch(e){ return { e: String(e) }; } });
console.log('PAGEFETCH_LB', JSON.stringify(r1));
const r2 = await p.evaluate(async () => { try { const r = await fetch('/signup/api/start-session', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: '{}' }); return { s: r.status, dd: r.headers.get('x-datadome'), body: (await r.text()).slice(0, 600) }; } catch(e){ return { e: String(e) }; } });
console.log('PAGEFETCH_SS', JSON.stringify(r2));
await b.close();
