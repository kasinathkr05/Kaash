// the stretch to the next checkpoint: figures, bar, reaching it, undoing it, hiding amounts
const {chromium}=require('playwright');const L=process.argv[2]||'dark';(async()=>{const b=await chromium.launch(),p=await b.newPage({colorScheme:L,viewport:{width:390,height:844},deviceScaleFactor:1.5});p.setDefaultTimeout(4000);p.on('pageerror',e=>console.log('FAIL',e.message));
const eq=(n,a,w)=>console.log(JSON.stringify(a)===JSON.stringify(w)?'ok   ':'FAIL ',n,JSON.stringify(a));
const docs=JSON.stringify({main:{start:8000,open:500,boxes:{b17:{d:'2026-12-20',at:1}}}});
await p.addInitScript(d=>{window.webkit={messageHandlers:{store:{postMessage:async m=>m.op=='load'?d:m.op=='inbox'?'{"items":[]}':true},share:{postMessage:async()=>1},haptic:{postMessage(){}}}}},docs);
await p.goto(require('./paths.cjs').page);await p.evaluate(()=>{const s=document.documentElement.style;s.setProperty('--safe-top','47px');s.setProperty('--safe-bottom','34px')});await p.waitForTimeout(700);
const S=n=>p.screenshot({path:`leg-${L}-${n}.png`}),T=q=>p.locator(q).innerText(),W=()=>p.evaluate(()=>document.getElementById('c-bar').style.width);
await p.evaluate(()=>document.querySelector('nav [data-go=savings]').click());await p.waitForTimeout(1300);await S(1);
const saved=8340;eq('left to the checkpoint',[await T('#c-more'),await T('#c-to'),await T('#c-pct')],['₹1,660 more','to reach ₹10,000','83%']);
await p.evaluate(()=>document.getElementById('b10').click());await p.waitForTimeout(1000);eq('a box moves it',[await T('#c-more'),await T('#c-pct')],['₹1,460 more','85%']);
await p.locator('#view').evaluate(e=>e.scrollTop=420);await p.waitForTimeout(500);eq('bar stays in view',await T('#c-next'),'₹1,460 more to reach ₹10,000\n10 of 96 boxes'.replace('10 of','2 of'));await S(2);
await p.locator('#view').evaluate(e=>e.scrollTop=0);await p.evaluate(()=>document.getElementById('b80').click());await p.waitForTimeout(600);eq('full before moving on',[await W(),await p.locator('#d-ask').evaluate(e=>e.open)],['100%',false]);await S(3);
await p.waitForTimeout(700);eq('then the milestone',(await T('#cheer')).split('\n')[0],'₹10,000');await S(4);await p.evaluate(()=>document.querySelector('#d-ask [data-close]').click());await p.waitForTimeout(1200);await S(5);
eq('next stretch',[await T('#c-more'),await T('#c-to'),await T('#c-pct'),await p.locator('#c-marks .hit').count()],['₹14,860 more','to reach ₹25,000','0%',1]);
await p.evaluate(()=>document.getElementById('c-eye').click());await p.waitForTimeout(400);eq('hidden',[/\d/.test(await T('#c-more')),await T('#c-pct')],[false,'']);
await p.evaluate(()=>document.getElementById('c-eye').click());await p.evaluate(()=>document.getElementById('b80').click());await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('#d-ask .bad').click());await p.waitForTimeout(1500);eq('unticking goes back',[await T('#c-more'),await p.locator('#c-marks .hit').count()],['₹1,460 more',0]);
await b.close()})()
