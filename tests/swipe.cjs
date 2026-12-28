// swipe down to close, with real touches
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await c.newPage();p.setDefaultTimeout(4000);p.on('pageerror',e=>console.log('FAIL',e.message));
await p.addInitScript(()=>{window.haps=[];window.webkit={messageHandlers:{store:{postMessage:async m=>m.op=='load'?JSON.stringify({main:{start:5000}}):m.op=='inbox'?'{"items":[]}':true},share:{postMessage:async()=>1},haptic:{postMessage:k=>haps.push(k)}}}});
await p.goto(require('./paths.cjs').page);await p.waitForTimeout(900);const s=await c.newCDPSession(p);
const eq=(n,a,x)=>console.log(JSON.stringify(a)===JSON.stringify(x)?'ok  ':'FAIL',n,JSON.stringify(a));
const at=async q=>{const r=await p.locator(q).first().boundingBox();return{x:r.x+r.width/2,y:r.y+r.height/2}},T=(type,pts)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
const drag=async(a,dx,dy,{n=8,gap=12,hold=0,mid}={})=>{await T('touchStart',[{...a,id:1}]);for(let i=1;i<=n;i++){await T('touchMove',[{x:a.x+dx*i/n,y:a.y+dy*i/n,id:1}]);await p.waitForTimeout(gap)}if(mid)await mid();await p.waitForTimeout(hold);await T('touchEnd',[])};
const open=id=>p.evaluate(i=>document.getElementById(i).open,id),wait=(t=330)=>p.waitForTimeout(t),off=id=>p.evaluate(i=>Math.round(new DOMMatrix(getComputedStyle(document.getElementById(i)).transform).m42),id);
const inc=async()=>{await p.locator('#b-inc').tap();await wait()};
await inc();await p.screenshot({path:'sw0.png'});let f;await drag(await at('#amt'),0,200,{hold:120,mid:async()=>{f=await off('d-tx');await p.screenshot({path:'sw1.png'})}});await wait();eq('follows finger, then closes',[f,await open('d-tx')],[194,false]);
await inc();await drag(await at('#amt'),0,70,{hold:150});await wait();eq('short pull springs back',[await open('d-tx'),await off('d-tx')],[true,0]);
await drag(await at('#amt'),0,70,{n:4,gap:0});await wait();eq('quick flick closes',await open('d-tx'),false);
await inc();const x0=await p.evaluate(()=>cats.scrollLeft);await drag(await at('#cats'),-150,12);await wait(200);eq('category row scrolls sideways',[await open('d-tx'),await off('d-tx'),await p.evaluate(x=>document.getElementById('cats').scrollLeft>x+40,x0)],[true,0,true]);
await p.evaluate(()=>{});await drag(await at('[data-k="5"]'),0,14);eq('sliding key still types',await p.locator('#amt').textContent(),'₹5');
await drag(await at('[data-k="2"]'),0,90,{hold:150});await wait();eq('pull on keypad types nothing',[await p.locator('#amt').textContent(),await open('d-tx')],['₹5',true]);
await drag(await at('#t-save'),0,60,{hold:150});await wait();eq('pull on Add does not save',await open('d-tx'),true);
await drag(await at('[data-k="2"]'),0,200);await wait();eq('closes from the keypad, nothing saved',[await open('d-tx'),await p.locator('#total').textContent()],[false,'₹0']);
await inc();eq('opens clean again',[await p.locator('#amt').textContent(),await off('d-tx')],['₹0',0]);await drag(await at('#d-tx [data-close]'),0,8);await wait();eq('X with a sliding finger',await open('d-tx'),false);
await p.locator('#b-set').tap();await wait();await drag({x:195,y:700},0,-400);await wait(500);const st=await p.evaluate(()=>document.getElementById('d-set').scrollTop);await drag({x:195,y:300},0,120,{hold:120});await wait();eq('settings scrolls, no close',[st>100,await p.evaluate(()=>document.getElementById('d-set').scrollTop)<st,await open('d-set'),await off('d-set')],[true,true,true,0]);
await p.evaluate(()=>document.getElementById('d-set').scrollTop=0);await drag({x:195,y:200},0,220);await wait();eq('settings closes from the top',await open('d-set'),false);
await p.locator('#b-set').tap();await wait();await p.locator('#s-wipe').tap();await wait();eq('confirm shown',await open('d-ask'),true);await drag(await at('#ask h2'),0,160);await wait();eq('confirm swiped away, erases nothing',[await open('d-ask'),await p.locator('#c-saved').textContent()],[false,'₹5,000']);
await inc();await p.locator('[data-k="7"]').tap();await p.locator('#t-save').tap();await wait();await drag(await at('#toast span'),0,50);await wait();eq('message bar swipes away',await p.evaluate(()=>[document.getElementById('toast').hidden,document.getElementById('total').textContent]),[true,'₹7']);
await inc();await p.touchscreen.tap(195,60);await wait();eq('tap outside closes',await open('d-tx'),false);
await b.close()})().catch(e=>{console.log('FAIL',e.message)})
