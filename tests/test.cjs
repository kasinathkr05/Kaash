const {chromium,devices}=require('playwright');
const stub=`(()=>{const K='fakedb';let d=JSON.parse(localStorage.getItem(K)||'null')||{main:{start:5000}};let L=[];window.failing=false;
const mg=(a,b)=>{const o={...(a&&typeof a=='object'?a:{})};for(const k in b)o[k]=b[k]&&typeof b[k]=='object'?mg(o[k],b[k]):b[k];return o};
const snap=()=>({metadata:{fromCache:false},docs:Object.keys(d).map(id=>({id,data:()=>JSON.parse(JSON.stringify(d[id]))}))});
const w=f=>async x=>{await new Promise(r=>setTimeout(r,20));if(window.failing)throw{code:'unavailable'};f(x);localStorage.setItem(K,JSON.stringify(d));L.forEach(c=>c(snap()))};
const col={doc:id=>({set:w(x=>d[id]=x),update:w(x=>{if(!d[id])throw{code:'invalid_argument'};d[id]=mg(d[id],x)}),delete:w(()=>{delete d[id]}),get:async()=>({exists:!!d[id],data:()=>d[id]})}),onSnapshot:n=>{L.push(n);setTimeout(()=>n(snap()),50)}};
window.kaashHost={use:async n=>n=='db'?{collection:()=>col}:n=='user'?{id:async()=>'u1'}:n=='downloads'?{save:async o=>{window.saved=o}}:null}})()`;
const part=process.argv[2];
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:760},deviceScaleFactor:1,reducedMotion:part=='C'?'no-preference':'reduce',isMobile:true,hasTouch:true});
// serve the Google font from the npm copy, so the tests need no network
const fs=require('fs'),F=require('./paths.cjs').font;
const b64=n=>fs.readFileSync(F+n+'-standard-normal.woff2').toString('base64');
const face=(n,u)=>`@font-face{font-family:"Anek Latin";font-weight:100 800;font-stretch:75% 125%;src:url(data:font/woff2;base64,${b64(n)});${u}}`;
await c.route('**fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:face('latin-ext','unicode-range:U+100-2BA,U+20A0-20C0')+face('latin','')}));
await c.route('http://app.test/**',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync(require('./paths.cjs').web,'utf8')}));
await c.addInitScript(stub);if(part=='A')await c.addInitScript(()=>Object.defineProperty(HTMLInputElement.prototype,'switch',{value:false,configurable:true}));const p=await c.newPage();p.setDefaultTimeout(4000);const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()=='error'&&errs.push(m.text()));
await p.clock.install({time:new Date('2026-12-23T15:30:00')});await p.clock.resume();
const T=id=>p.locator('#'+id).textContent();const eq=(n,a,x)=>console.log(a===x?'ok  ':'FAIL',n,a,a===x?'':'expected '+x);const shot=n=>p.screenshot({path:n+'.png'});
const add=async(k,amt,cat,note)=>{await p.click(k=='in'?'#b-inc':'#b-exp');for(const x of String(amt)){await p.click(`[data-k="${x}"]`);await p.waitForTimeout(62)}if(cat)await p.click(`[data-c=${cat}]`);if(note)await p.fill('#t-note',note);if(note=='Lunch')await shot('add');await p.click('#t-save')};
await p.goto('http://app.test/');await p.waitForTimeout(400);
if(part=='C'){
await p.waitForTimeout(1600);await add('in',25000,'salary');await p.waitForTimeout(250);const mid=await T('total');console.log(mid!=='₹0'&&mid!=='₹25,000'?'ok  ':'FAIL','counting',mid);await p.waitForTimeout(900);eq('counts to exact total',await T('total'),'₹25,000');
await add('out',180.5,'food');await p.waitForTimeout(1000);eq('exact paise',await T('total'),'₹24,819.50');
await p.click('nav [data-go=savings]');await p.waitForTimeout(260);await shot('anim1');await p.waitForTimeout(1500);eq('saved counts',await T('c-saved'),'₹5,000');eq('entrance ends',await p.locator('.enter').count(),0);
await p.click('#b3');await p.click('#b4');await p.waitForTimeout(1000);eq('two quick ticks',await T('c-saved'),'₹5,140');
await p.click('nav [data-go=activity]');await p.waitForTimeout(420);await shot('anim2');await p.click('#m-prev');await p.click('#m-next');await p.waitForTimeout(1700);await shot('anim3');
await p.click('nav [data-go=home]');for(let i=0;i<4;i++)await p.click('#b-eye');await p.waitForTimeout(1000);eq('eye toggled 4x',await T('total'),'₹24,819.50');
const fps=await p.evaluate(()=>new Promise(r=>{let n=0,t=performance.now();(function f(){n++;performance.now()-t<1000?requestAnimationFrame(f):r(n)})()}));console.log('frames/s',fps);
}else if(part=='A'){
eq('home excludes savings',await T('total'),'₹0');await shot('home0');
const h=await p.locator('#p-home').innerText();eq('no savings on home',/sav|5,000/i.test(h),false);
await p.click('#b-set');await p.fill('#s-open','12,500.50');await p.waitForTimeout(250);await shot('set');await p.click('#s-osave');eq('bank start',await T('total'),'₹12,500.50');
await p.click('nav [data-go=savings]');eq('saved',await T('c-saved'),'₹5,000');
await p.click('#b50');await p.click('#b7');eq('any order, no question',await T('c-saved'),'₹6,140');await p.click('#toast button');eq('undo',await T('c-saved'),'₹6,000');
eq('no any-amount button',await p.locator('#c-any').count(),0);await p.waitForTimeout(1800);await shot('sav');
await p.locator('#c-list').scrollIntoViewIfNeeded();await p.locator('#view').evaluate(e=>e.scrollTop=99999);await shot('hist');
await p.click('nav [data-go=home]');eq('bank untouched',await T('total'),'₹12,500.50');
await add('in',25000,'salary','December');await add('out',180,'food','Lunch');await add('out',1250.5,'fuel');
eq('total',await T('total'),'₹36,070');await p.waitForTimeout(100);await p.click('nav [data-go=savings]');eq('savings untouched',await T('c-saved'),'₹6,000');
await p.click('nav [data-go=home]');await p.click('#h-budget');await p.fill('#u-total','10000');await p.fill('#u-fuel','1000');await p.click('#u-save');await shot('home1');
await p.click('[data-quick=bus]').catch(()=>{});await p.evaluate(()=>document.querySelectorAll('dialog').forEach(d=>d.close()));
await p.locator('#h-quick button').first().click();eq('quick add opens sheet',await p.locator('#d-tx').evaluate(d=>d.open),true);await p.click('#d-tx [data-close]');
const bill=async(n,a,d)=>{await p.click('#b-bill');await p.fill('#l-name',n);await p.fill('#l-amt',a);await p.fill('#l-day',d);if(n=='WiFi')await shot('bill');await p.click('#l-save')};
await bill('WiFi','799','28');await bill('<i>Rent','4000','23');await bill('Gym','500','5');eq('bills due (Gym starts next month)',await p.locator('.bill').count(),2);
await p.click('.bill .pay >> nth=0');eq('paid bill is an expense',await T('total'),'₹32,070');await p.click('#toast button');eq('undo payment',await T('total')+await p.locator('.pay').count(),'₹36,0702');
await p.click('.bill .pay >> nth=0');eq('today',await T('h-today'),'₹5,430.50');await p.waitForTimeout(100);await p.setViewportSize({width:390,height:1250});await shot('homeN');await p.setViewportSize({width:390,height:760});
eq('switches laid',await p.locator('#b50 .hap').count(),1);
await p.click('#b-eye');eq('nothing leaks',/₹\d/.test(await p.locator('#p-home').innerText()),false);await p.click('nav [data-go=savings]');await p.click('#c-eye');eq('eye on savings page',await T('c-saved'),'₹6,000');await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('fakedb'));d.m202612.items['m202612-old']={k:'dep',amt:350,n:'',d:'2026-12-22',at:1};localStorage.setItem('fakedb',JSON.stringify(d))});await p.reload();await p.waitForTimeout(400);eq('old amount still counts',await T('c-saved'),'₹6,350');await p.locator('[data-dep]').click();await p.click('#ask [data-i="1"]');eq('and can be taken back',await T('c-saved'),'₹6,000');
await p.setViewportSize({width:390,height:1700});await p.click('nav [data-go=activity]');await shot('act');eq('no savings in monthly',await p.locator('#p-activity .sv').count(),0);await p.click('[data-q=Fuel]');eq('cat filter',await p.locator('#m-list .tx').count(),1);await p.click('nav [data-go=home]');await p.click('nav [data-go=activity]');eq('filter cleared',await p.locator('#m-list .tx').count()>1,true);await p.setViewportSize({width:390,height:760});await p.click('nav [data-go=savings]');await p.locator('#view').evaluate(e=>e.scrollTop=350);const vb=await p.locator('.box').evaluateAll(a=>{const v=document.getElementById('view').getBoundingClientRect();return a.filter(b=>{const r=b.getBoundingClientRect();return r.top<v.bottom-10&&r.bottom>v.bottom})[0]?.id});if(vb)await p.evaluate(i=>document.getElementById(i).click(),vb);eq('ticking never moves the page',vb+await p.locator('#view').evaluate(e=>e.scrollTop),vb+350);
}else{
await p.evaluate(()=>window.failing=true);await add('out',100,'food');await p.waitForTimeout(100);eq('offline shows',await T('total'),'−₹100');
await p.reload();await p.waitForTimeout(500);eq('offline entry survives reload',await T('total'),'−₹100');eq('outbox empty',await p.evaluate(()=>localStorage.getItem('kaash-outbox')),'[]');
await p.click('[data-tx]');await p.click('#t-del');eq('deleted',await T('total'),'₹0');await p.click('#toast button');eq('delete undone',await T('total'),'−₹100');
await p.click('nav [data-go=savings]');for(const id of await p.locator('.box').evaluateAll(a=>a.map(x=>x.id))){await p.evaluate(i=>document.getElementById(i).click(),id);if(await p.locator('#d-ask').evaluate(d=>d.open))await p.click('#ask [data-close]')}
await p.waitForTimeout(1100);if(await p.locator('#d-ask').evaluate(d=>d.open))await p.click('#ask [data-close]');eq('all ticked',await T('c-saved'),'₹1,00,000');await p.click('nav [data-go=home]');eq('bank same',await T('total'),'−₹100');
await p.click('#b-set');await p.click('#s-csv');console.log((await p.evaluate(()=>window.saved.data)).split('\n').slice(0,3));
await p.click('#s-back');const bk=await p.evaluate(()=>window.saved.data);
await p.fill('#s-start','4000');await p.click('#s-save');console.log(await T('s-msg'));
await p.click('#s-wipe');await p.click('#ask [data-i="1"]');await p.waitForTimeout(300);await p.click('#toast button');await p.waitForTimeout(300);eq('erase undone',await T('c-saved'),'₹1,00,000');await p.click('#b-set');await p.click('#s-wipe');await p.click('#ask [data-i="1"]');await p.waitForTimeout(300);await p.reload();await p.waitForTimeout(300);await p.click('nav [data-go=savings]');eq('wiped',await T('c-saved'),'₹0');
const file=(n,d)=>p.setInputFiles('#s-file',{name:n,mimeType:'application/json',buffer:Buffer.from(d)});
await p.click('nav [data-go=home]');await p.click('#b-set');await file('x.json','{"app":"other"}');await p.waitForTimeout(100);console.log(await T('s-rmsg'));eq('bad file changes nothing',await T('total'),'₹0');
await file('b.json',bk);await p.waitForTimeout(100);await shot('rest');await p.click('#ask [data-i="1"]');await p.waitForTimeout(400);eq('restored bank',await T('total'),'−₹100');await p.waitForTimeout(700);eq('restored savings',await T('c-saved'),'₹1,00,000');await p.reload();await p.waitForTimeout(400);await p.waitForTimeout(700);eq('restore lasts',await T('c-saved'),'₹1,00,000');
const now=await p.evaluate(()=>JSON.parse(localStorage.getItem('fakedb'))),norm=o=>JSON.stringify(Object.fromEntries(Object.entries(o).sort()));eq('identical to backup',norm(now)===norm(JSON.parse(bk).docs),true);
await p.click('nav [data-go=home]');
}
await p.click('nav [data-go=home]');await p.setViewportSize({width:320,height:560});eq('no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth),320);await p.click('#b-exp');await p.waitForTimeout(300);await shot('small'+part);
console.log('errors',errs);await b.close()})().catch(e=>{console.error(e);process.exit(1)});
