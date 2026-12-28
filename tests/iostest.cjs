const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:800},reducedMotion:'reduce'});p.setDefaultTimeout(4000);p.on('pageerror',e=>console.log('ERR',e.message));
let file=null,shared=null,h=[];await p.exposeFunction('nStore',m=>{if(m.op=='load')return file||'{"main":{"start":5000}}';JSON.parse(m.json);file=m.json;return true});await p.exposeFunction('nShare',m=>{shared=m;return true});await p.exposeFunction('nHap',m=>{h.push(m)});
await p.addInitScript(()=>{window.webkit={messageHandlers:{store:{postMessage:m=>nStore(m)},share:{postMessage:m=>nShare(m)},haptic:{postMessage:m=>{nHap(m)}}}}});
const T=id=>p.locator('#'+id).textContent(),eq=(n,a,x)=>console.log(a===x?'ok  ':'FAIL',n,a);const u=require('./paths.cjs').page;
await p.goto(u);await p.waitForTimeout(300);await p.click('#b-exp');for(const k of'250')await p.click(`[data-k="${k}"]`);await p.click('#t-save');eq('expense',await T('total'),'−₹250');
await p.click('nav [data-go=savings]');await p.click('#b10');await p.click('#b20');await p.waitForTimeout(200);eq('saved',await T('c-saved'),'₹5,600');console.log('file',file);console.log('haptics',h.join());h.length=0;await p.click('[data-dep],.tx.sv >> nth=0').catch(()=>{});await p.waitForTimeout(100);console.log('row',h.join());await p.evaluate(()=>document.querySelectorAll('dialog').forEach(d=>d.close()));
await p.evaluate(()=>localStorage.clear());await p.goto(u.replace('index','index')+'#home');await p.reload();await p.waitForTimeout(900);eq('reopen',await T('c-saved'),'₹5,600');eq('reopen home',await T('total'),'−₹250');
eq('no banner',await T('warn'),'');await p.evaluate(()=>document.getElementById('s-csv').click());await p.waitForTimeout(100);console.log('csv',shared?.filename,shared?.data.length);
await b.close()})()
