const {chromium}=require('playwright'),fs=require('fs'),read=new Function(fs.readFileSync(require('./paths.cjs').rules,'utf8')+';return readBankSms')();
const eq=(n,a,x)=>console.log(JSON.stringify(a)===JSON.stringify(x)?'ok  ':'FAIL',n,JSON.stringify(a));
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});p.setDefaultTimeout(4000);p.on('pageerror',e=>console.log('FAIL',e.message));
let file='{"main":{"start":5000}}',inbox={};const now=new Date('2026-12-23T16:30:00').getTime();await p.clock.install({time:now});await p.clock.resume();const sms=(t,at=now)=>{const r=read(t);if(r)inbox[r.key]={...r,at}};
await p.exposeFunction('nStore',m=>{if(m.op=='load')return file;if(m.op=='inbox')return JSON.stringify({items:Object.values(inbox),last:now,kind:'out'});if(m.op=='inboxDone'){m.keys.forEach(k=>delete inbox[k]);return true}file=m.json;return true});
await p.addInitScript(()=>{window.webkit={messageHandlers:{store:{postMessage:m=>nStore(m)},share:{postMessage:async()=>1},haptic:{postMessage(){}}}}});
const T=i=>p.locator('#'+i).textContent(),take=async()=>{await p.evaluate(()=>kaashTake());await p.waitForTimeout(150)},n=()=>Object.values(JSON.parse(file)).flatMap(d=>Object.values(d.items||{})).filter(Boolean).length;
const A='Sent Rs.250.00 From HDFC Bank A/C *1234 To SWIGGY On 23/12/26 Ref 635712345678 Not You?';
sms(A);await p.goto(require('./paths.cjs').page);await p.waitForTimeout(700);
eq('waiting payment added on opening',[await T('total'),n(),Object.keys(inbox).length],['−₹250',1,0]);await p.screenshot({path:'sms1.png'});
sms(A);await take();sms('Rs 250 paid to SWIGGY via UPI. UPI Ref 635712345678');await take();eq('same payment once',[await T('total'),n(),Object.keys(inbox).length],['−₹250',1,0]);
sms('An amount of INR 250.00 has been DEBITED to your account XXX123 on 23/12/2026.');await take();eq('second message without a reference',n(),1);
sms('Rs 250.00 debited via UPI on 23-12-2026 to VPA auto1@okaxis.Ref No 635712345999.');await take();eq('another payment of the same amount counts',[await T('total'),n()],['−₹500',2]);
await p.click('#toast button');await p.waitForTimeout(150);eq('undo',[await T('total'),n()],['−₹250',1]);
sms('Rs 250.00 debited via UPI on 23-12-2026 to VPA auto1@okaxis.Ref No 635712345999.');await take();eq('undone stays undone',n(),1);
await p.click('#recent .tx');await p.click('[data-c=fun]');await p.click('#t-save');sms('Sent Rs.90.00 From HDFC Bank A/C *1234 To SWIGGY On 23/12/26 Ref 635712345700');await take();eq('learns the category you chose',JSON.parse(file).m202612.items['m202612-sr635712345700o'].c,'fun');
sms('Received Rs.2000.00 in your Kotak Bank AC X1234 from anu.k@okicici on 23-12-26.UPI Ref:635712345685.');await take();eq('income',[await T('total'),await p.evaluate(()=>document.getElementById('toast').innerText)],['₹1,660','₹2,000 income added from SMS\nUndo']);
await p.click('nav [data-go=savings]');await p.waitForTimeout(100);eq('savings untouched',await T('c-saved'),'₹5,000');
await p.click('nav [data-go=home]');await p.click('#b-set');await p.locator('#s-sms').scrollIntoViewIfNeeded();await p.waitForTimeout(200);await p.screenshot({path:'sms2.png'});eq('status',(await T('s-smsg')).endsWith('added.'),true);await b.close()})().catch(e=>{console.log('FAIL',e.message)})
