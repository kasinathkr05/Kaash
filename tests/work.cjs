// work to deliver: add, due dates, clients, tick when delivered, then the money
const {chromium}=require('playwright');const L=process.argv[2]||'dark';(async()=>{const b=await chromium.launch(),x=await b.newContext({colorScheme:L,viewport:{width:390,height:844},hasTouch:true}),p=await x.newPage();p.setDefaultTimeout(4000);p.on('pageerror',e=>console.log('FAIL',e.message));
const eq=(n,a,w)=>console.log(JSON.stringify(a)===JSON.stringify(w)?'ok   ':'FAIL ',n,JSON.stringify(a)),T=q=>p.locator(q).innerText(),all=q=>p.locator(q).allInnerTexts(),w=n=>p.waitForTimeout(n),items=()=>p.evaluate(()=>JSON.parse(saved).f202612.items);
await p.clock.install({time:new Date('2026-12-30T16:30:00')});await p.clock.resume();
await p.addInitScript(d=>{window.saved=d;window.webkit={messageHandlers:{store:{postMessage:async m=>{if(m.op=='load')return d;if(m.op=='inbox')return'{"items":[]}';if(m.op=='save')window.saved=m.json;return true}},share:{postMessage:async m=>{window.sent=m}},haptic:{postMessage(){}}}}},JSON.stringify({main:{start:5000,open:12500}}));
await p.goto(require('./paths.cjs').page);await w(700);
eq('tab order',await all('nav button'),['Home','Savings','Freelance','Monthly']);
await p.tap('nav [data-go=freelance]');await w(300);eq('starts on work',[await T('#f-n'),await T('#f-add')],['All done','Add work']);
const add=async(amt,t,n,by,d)=>{await p.tap('#b-free');await w(300);for(const k of amt)await p.tap(`[data-k="${k}"]`);if(t)await p.fill('#t-type',t);if(n)await p.fill('#t-note',n);if(d)await p.fill('#t-more',d);if(by)await p.fill('#t-date',by);await p.tap('#t-save');await w(1000)};
await p.tap('#b-free');await w(300);eq('to do is chosen, nothing to save yet',[await p.getAttribute('#fseg','data-k'),await p.isDisabled('#t-save'),await p.inputValue('#t-date'),await p.isVisible('#t-opt')],['todo',true,'',true]);await p.evaluate(()=>document.getElementById('d-tx').close());
await add('2500','Poster design','Anu Bakery','2026-12-31','A3');eq('toast',(await T('#toast')).split('\n')[0],'Work added, to deliver tomorrow');
await add('','Logo design','Rahul','2027-01-20');await add('6000','Video editing','anu bakery','2026-12-28');await add('500','Thumbnail','Studio K');
eq('hero',[await T('#f-n'),await T('#f-nx'),await T('#f-worth')],['4 jobs','1 job is late','₹9,000']);
eq('groups',await all('#f-list .day'),['Late','Next 7 days','Later','No date yet']);
eq('order',await all('.job b'),['Video editing','Poster design','Logo design','Thumbnail']);eq('days',await all('.when'),['2 days late','Tomorrow','20 Jan']);
eq('clients',await all('#f-who button'),['Everyone','Anu Bakery 2','Rahul 1','Studio K 1']);
await p.tap('#f-who button >> nth=1');await w(200);eq('one client',await all('.job b'),['Video editing','Poster design']);await p.tap('#f-who button >> nth=0');
await p.tap('#f-seg [data-v=income]');await w(900);eq('not income yet',[await T('#f-total'),await T('#f-due')],['₹0','₹0']);await p.tap('#f-seg [data-v=work]');await w(300);
await p.locator('.tickb').nth(1).tap();await w(1300);eq('delivered',[await T('#f-n'),await T('#f-due2'),(await T('.bill')).includes('Poster design')],['3 jobs','₹2,500',true]);
await p.tap('#toast button');await w(900);eq('undo',[await T('#f-n'),await T('#f-due2'),await all('.when')],['4 jobs','₹0',['2 days late','Tomorrow','20 Jan']]);
await p.locator('.tickb').nth(1).tap();await w(1300);await p.evaluate(()=>document.getElementById('toast').hidden=true);await p.tap('[data-got]');await w(900);await p.tap('#f-seg [data-v=income]');await w(1000);eq('then paid',[await T('#f-total'),await T('#f-due')],['₹2,500','₹0']);
await p.tap('#f-seg [data-v=work]');await w(300);await p.evaluate(()=>document.getElementById('toast').hidden=true);await p.locator('.tickb').nth(1).tap();await w(400);eq('no price: asked for',[await p.getAttribute('#fseg','data-k'),await p.isDisabled('#t-save'),await p.inputValue('#t-date')],['due',true,'2026-12-30']);
for(const k of'900')await p.tap(`[data-k="${k}"]`);await p.tap('#t-save');await w(1000);eq('priced',[await T('#f-n'),await T('#f-due2')],['2 jobs','₹900']);
await p.locator('.job .main').first().tap();await w(300);eq('edit',[await p.inputValue('#t-date'),await T('#t-save'),await p.inputValue('#t-note')],['2026-12-28','Update work','Anu Bakery']);await p.fill('#t-date','2027-01-02');await p.tap('#t-save');await w(900);eq('moved',await all('.when'),['Sat, 2 Jan']);
await p.locator('.job .main').first().tap();await w(300);await p.fill('#t-date','');await p.tap('#t-save');await w(900);eq('date removed',await all('.when'),[]);
{const c=await x.newCDPSession(p);await p.locator('.job').last().scrollIntoViewIfNeeded();const q=await p.locator('.job').last().boundingBox(),t=(y,x)=>c.send('Input.dispatchTouchEvent',{type:y,touchPoints:y==='touchEnd'?[]:[{x,y:q.y+25}]});await t('touchStart',330);for(let i=330;i>150;i-=15)await t('touchMove',i);await t('touchEnd');await w(1100);eq('pull left deletes',await T('#f-n'),'1 job');await p.tap('#toast button');await w(700);eq('and undo',await T('#f-n'),'2 jobs')}
await p.tap('nav [data-go=home]');await w(900);eq('bank balance untouched',await T('#total'),'₹12,500');
await p.tap('#b-exp');await w(300);eq('expense sheet as before',[await p.isVisible('#t-more'),await p.isVisible('#t-opt'),await p.isVisible('#fseg'),await p.inputValue('#t-date')],[false,false,false,'2026-12-30']);await p.evaluate(()=>document.getElementById('d-tx').close());
await p.evaluate(()=>document.getElementById('s-csv').click());await w(200);eq('CSV',await p.evaluate(()=>/to do"?,"?Thumbnail/.test(sent.data)),true);
eq('saved shape',Object.values(await items()).filter(Boolean).map(i=>[i.w,i.st||'',i.due||0]).sort(),[['Logo design','',1],['Poster design','',0],['Thumbnail','todo',0],['Video editing','todo',0]]);await b.close()})()
