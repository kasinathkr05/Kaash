// weekly summary, bill reminders, budget alerts, categories
const fs=require('fs'),r=new Function(fs.readFileSync(require('./paths.cjs').rules,'utf8')+';return{kaashPlan,guessCat,weekSum,kaashSms}')();
const eq=(n,a,x)=>console.log(JSON.stringify(a)===JSON.stringify(x)?'ok  ':'FAIL',n,JSON.stringify(a)===JSON.stringify(x)?'':JSON.stringify(a)+' expected '+JSON.stringify(x));
const T=(...a)=>new Date(...a).getTime(),wed=T(2026,11,23,18),o=(amt,c,d,k='out')=>({k,amt,c,n:'',d,at:1});
const docs={main:{budget:5000,caps:{food:1000},bills:{l1:{n:'Rent',amt:4000,day:28,c:'rent'},l2:{n:'WiFi',amt:500,day:5,c:'bills'},l3:null},paid:{'2026-12':{l2:'m202612-p'}}},
 m202612:{items:{a:o(500,'food','2026-12-22'),b:o(350,'food','2026-12-21'),c:o(300,'fuel','2026-12-23'),x:null,s:o(900,'dep','2026-12-22','dep'),d:o(1000,'food','2026-11-30'),e:o(1500,'fuel','2026-12-16'),'m202612-p':o(500,'bills','2026-12-05'),g:o(9,'salary','2026-12-22','in')}}};
let p=r.kaashPlan(docs,[],wed);
eq('week',[p.later.filter(x=>/week/.test(x.id)).length,p.later.find(x=>/week/.test(x.id)).title,p.later.find(x=>/week/.test(x.id)).body,p.later.find(x=>/week/.test(x.id)).at===T(2026,11,27,20)],[4,'You spent ₹1,150 this week','₹350 less than last week. Most went to Food, ₹850.',true]);
eq('bills',p.later.filter(x=>/bill/.test(x.id)).map(x=>[x.title,new Date(x.at).toString().slice(4,21)]),[['Rent is due tomorrow','Dec 27 2026 10:00'],['WiFi is due tomorrow','Jan 04 2027 10:00'],['Rent is due tomorrow','Jan 27 2027 10:00']]);
eq('80% alert for food only',p.alerts.map(a=>[a.id,a.title,a.body]),[['2026-12-food-1000-80','85% of your food budget used','₹150 left for 8 more days this month.']]);
p=r.kaashPlan(docs,[{k:'out',amt:200,c:'food',n:'Swiggy',key:'r1o',at:wed}],wed);eq('a waiting payment counts',[p.alerts[0].title,p.alerts[0].also,p.later.find(x=>/week/.test(x.id)).title],['Food budget used up',['2026-12-food-1000-80'],'You spent ₹1,350 this week']);
eq('muted',r.kaashPlan({...docs,main:{...docs.main,mute:{week:1,bills:1,budget:1}}},[],wed),{later:[],alerts:[]});
eq('Sunday 9 PM plans the next week',new Date(r.kaashPlan(docs,[],T(2026,11,27,21)).later.filter(x=>/week/.test(x.id))[0].at).getDate(),3);
eq('due today',r.kaashPlan(docs,[],T(2026,11,27,11)).later.some(x=>x.title==='Rent is due today'&&new Date(x.at).getDate()===28),true);
eq('empty app',r.kaashPlan({},[],wed).later.length,4);
eq('guesses',['Lunch','Sree Krishna Bakery','KSEB','Milma Booth','Auto','Uber','Medicine','ചായ','Anu K','Indian Oil','Amma','School fees','Autograph Men','Business','Teak wood'].map(n=>r.guessCat('out',n)),['food','food','bills','grocery','travel','travel','health','food','','fuel','family','study','','','']);
const m='Sent Rs.250.00 From HDFC Bank A/C *1234 To RAJU STORES On 23/12/26 Ref 635712345678';
eq('learned choice wins',[r.kaashSms(m,{}).label,r.kaashSms(m,{main:{learn:{'out:raju stores':'fun'}}}).label],['Groceries','Fun']);
eq('bank words do not mislead',r.guessCat('out','','auto debit of rs 200, fuel surcharge waived'),'');
{const f=(st,w,n,by,amt)=>({k:'fr',st,w,n,by,amt,d:'2026-12-20',at:1}),d={main:{mute:{week:1}},f202612:{items:{a:f('todo','Poster design','Anu Bakery','2026-12-25',2500),b:f('todo','Logo','','2026-12-28',0),c:f('todo','Video editing','Rahul','2026-12-28',9),d:f(null,'Old','','2026-12-29',5),e:f('todo','Late','','2026-12-20',5),z:null}}},l=q=>r.kaashPlan(q,[],wed).later.map(x=>[x.title,x.body,new Date(x.at).toString().slice(4,21),x.open]);
eq('work to deliver',l(d),[['Poster design is to be delivered tomorrow','For Anu Bakery, ₹2,500','Dec 24 2026 10:00','freelance'],['2 jobs to deliver tomorrow','Logo, Video editing for Rahul.','Dec 27 2026 10:00','freelance']]);
eq('work muted',l({...d,main:{mute:{week:1,work:1}}}),[])}
