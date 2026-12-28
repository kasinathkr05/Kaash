const {chromium}=require('playwright'),fs=require('fs');
const stub=fs.readFileSync(__dirname+'/test.cjs','utf8').match(/const stub=`([\s\S]*?)`;\nconst part/)[1];
const eq=(n,a,x)=>console.log(a===x?'ok  ':'FAIL',n,a,a===x?'':'expected '+x);
(async()=>{const b=await chromium.launch(),o={viewport:{width:390,height:760},reducedMotion:'reduce'};
const p=await b.newPage(o);p.setDefaultTimeout(4000);let file=null,shared=null;
await p.exposeFunction('nStore',m=>{if(m.op=='load')return file||'{"main":{"start":5000}}';file=m.json;return true});await p.exposeFunction('nShare',m=>{shared=m;return true});
await p.addInitScript(()=>{window.webkit={messageHandlers:{store:{postMessage:m=>nStore(m)},share:{postMessage:m=>nShare(m)},haptic:{postMessage(){}}}}});
await p.goto(require('./paths.cjs').page);await p.waitForTimeout(300);
for(const [k,a] of [['inc','9000'],['exp','250']]){await p.click('#b-'+k);for(const d of a){await p.click(`[data-k="${d}"]`);await p.waitForTimeout(70)}await p.click('#t-save');await p.waitForTimeout(150)}
await p.click('nav [data-go=savings]');for(const i of [10,20,50])await p.click('#b'+i);await p.waitForTimeout(200);
await p.click('nav [data-go=home]');const read=async q=>{await q.waitForTimeout(600);const t={};for(const i of['total','c-saved'])t[i]=await q.locator('#'+i).textContent();return JSON.stringify(t)};const was=await read(p);
await p.click('#b-set');await p.click('#s-back');await p.waitForTimeout(200);console.log(shared.filename,shared.data.length,was);
const c=await b.newContext({...o,isMobile:true,hasTouch:true});await c.addInitScript(stub);await c.route('http://app.test/**',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync(require('./paths.cjs').web,'utf8')}));await c.route('**fonts.g**',r=>r.abort());
const w=await c.newPage();w.setDefaultTimeout(4000);w.on('pageerror',e=>console.log('FAIL',e.message));await w.goto('http://app.test/');await w.waitForTimeout(500);
await w.click('#b-exp');await w.click('[data-k="9"]');await w.click('#t-save'); // a leftover that must go
await w.click('#b-set');const [fc]=await Promise.all([w.waitForEvent('filechooser'),w.click('#s-rest')]);await fc.setFiles({name:shared.filename,mimeType:'application/json',buffer:Buffer.from(shared.data)});
await w.waitForTimeout(300);console.log(await w.locator('#d-ask').innerText().catch(()=>w.locator('dialog[open]').last().innerText()));await w.click('#ask [data-i="1"]');await w.waitForTimeout(600);
eq('web equals phone',await read(w),was);await w.evaluate(()=>{for(const k of Object.keys(localStorage))if(k!=='fakedb')localStorage.removeItem(k)});await w.reload();await w.waitForTimeout(500);eq('after reopening',await read(w),was);
eq('stored docs equal',await w.evaluate(()=>{const s=x=>x&&typeof x=='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,s(x[k])])):x;return JSON.stringify(s(JSON.parse(localStorage.fakedb)))}),JSON.stringify((s=>s(JSON.parse(shared.data).docs))(function s(x){return x&&typeof x=='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,s(x[k])])):x})));
await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)})
