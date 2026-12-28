// real touches: sliding fingers, fast typing, tapping while the page glides, with a year of entries on a slow phone
const {chromium}=require('playwright');const F=process.argv[2]||require('./paths.cjs').phone;
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await c.newPage();p.setDefaultTimeout(4000);p.on('pageerror',e=>console.log('FAIL',e.message));
const docs={main:{start:5000,budget:20000,boxes:{b5:{d:'2026-12-20',at:1}}}},cs=['food','fuel','grocery','shop','travel'];const now=new Date();for(let i=0;i<12;i++){const d=new Date(now.getFullYear(),now.getMonth()-i,1),k=d.getFullYear()+String(d.getMonth()+1).padStart(2,'0'),it={};for(let j=0;j<120;j++)it[`m${k}-${j}`]={k:j%30?'out':'in',amt:j%30?50+j:20000,c:j%30?cs[j%5]:'salary',n:'',d:`${k.slice(0,4)}-${k.slice(4)}-${String(1+j%28).padStart(2,'0')}`,at:j};docs['m'+k]={items:it}}
await p.addInitScript(d=>{window.haps=[];window.webkit={messageHandlers:{store:{postMessage:async m=>m.op=='load'?d:true},share:{postMessage:async()=>1},haptic:{postMessage:k=>{if(!k.startsWith("bar"))haps.push(k)}}}}},JSON.stringify(docs));
await p.goto('file://'+F);await p.evaluate(()=>document.documentElement.style.setProperty('--safe-bottom','34px'));await p.waitForTimeout(1500);
const s=await c.newCDPSession(p);await s.send('Emulation.setCPUThrottlingRate',{rate:4});
const at=async q=>{const r=await p.locator(q).boundingBox();return{x:r.x+r.width/2,y:r.y+r.height/2}};
const T=(type,pts)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
const eq=(n,a,x)=>console.log(JSON.stringify(a)===JSON.stringify(x)?'ok  ':'FAIL',n,JSON.stringify(a),JSON.stringify(a)===JSON.stringify(x)?'':'expected '+JSON.stringify(x));
const tab=()=>p.evaluate(()=>document.querySelector('nav [aria-current]').dataset.go);
const slide=async(q,d)=>{const a=await at(q);await T('touchStart',[{...a,id:1}]);for(let i=1;i<=3;i++)await T('touchMove',[{x:a.x+d*i/3,y:a.y-d*i/6,id:1}]);await T('touchEnd',[])};
await p.evaluate(()=>haps.length=0);await slide('nav [data-go=activity]',20);await p.waitForTimeout(60);eq('Monthly with a sliding finger',[await tab(),await p.evaluate(()=>haps.length)],['activity',1]);
let got=0;for(let i=0;i<30;i++){const t=['home','savings','activity'][i%3];await slide(`nav [data-go=${t}]`,i%2*18);if(await tab()===t)got++}eq('30 quick tab taps',got,30);
await p.waitForTimeout(300);const v=await at('#view');s.send('Input.synthesizeScrollGesture',{x:195,y:600,yDistance:-900,speed:3000}).catch(()=>{});await p.waitForTimeout(150);await slide('nav [data-go=home]',4);await p.waitForTimeout(400);eq('tab while scrolling',await tab(),'home');
await p.evaluate(()=>document.getElementById('view').scrollTop=0);await p.waitForTimeout(500);await p.touchscreen.tap(...Object.values(await at('#b-exp')));await p.waitForTimeout(500);
const k={};for(const d of '123456789')k[d]=await at(`[data-k="${d}"]`);
await T('touchStart',[{...k[1],id:1}]);await T('touchStart',[{...k[1],id:1},{...k[2],id:2}]);await T('touchEnd',[]);await T('touchStart',[{...k[3],id:3}]);await T('touchEnd',[]);eq('two thumbs',await p.locator('#amt').textContent(),'₹123');
const go=await at('#t-save');await p.evaluate(()=>haps.length=0);await slide('#t-save',15);await p.waitForTimeout(300);eq('save once',[await p.locator('#d-tx').evaluate(e=>e.open),await p.evaluate(()=>haps.join())],[false,'heavy']);
eq('message bar clear of the tabs',await p.evaluate(()=>document.getElementById('toast').getBoundingClientRect().bottom<=document.querySelector('nav').getBoundingClientRect().top),true);
await slide('#b-eye',12);await p.waitForTimeout(100);eq('eye hides once',(await p.locator('#total').textContent()).includes('•'),true);await slide('#b-eye',0);
const ms=[];for(const t of['savings','activity','home','activity','savings','home']){await p.waitForTimeout(1200);ms.push(await p.evaluate(t=>new Promise(r=>{const a=performance.now();document.querySelector(`nav [data-go=${t}]`).click();requestAnimationFrame(()=>requestAnimationFrame(()=>r(Math.round(performance.now()-a))))}),t))}console.log('ms to show a tab, 4x slower CPU',ms.join());
await p.waitForTimeout(1200);console.log('ms to save an entry',await p.evaluate(()=>{document.getElementById('b-exp').click();document.querySelector('[data-k="5"]').click();const a=performance.now();document.getElementById('t-save').click();return Math.round(performance.now()-a)}));
await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)})
