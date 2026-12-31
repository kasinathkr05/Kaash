/* Rules shared by the page and by KaashApp.swift, which runs this same text in JavaScriptCore:
   categories, reading bank messages, the week's figures and what to notify about.
   Plain JavaScript only: no page, no storage. */
const CATS={
 out:[['food','Food','utensils'],['grocery','Groceries','shopping-basket'],['fuel','Fuel','fuel'],['travel','Bus, taxi','bus'],['shop','Shopping','shopping-bag'],['bills','Bills','receipt-indian-rupee'],['rent','Rent','house'],['recharge','Recharge','smartphone'],['health','Health','heart-pulse'],['study','Education','graduation-cap'],['fun','Fun','clapperboard'],['trip','Trips','plane'],['family','Family','users'],['care','Self care','sparkles'],['loan','EMI, loan','landmark'],['giftout','Gifts','gift'],['subs','Subscriptions','repeat'],['otherout','Other','ellipsis']],
 in:[['salary','Salary','briefcase'],['business','Business','store'],['freelance','Freelance','laptop'],['pocket','Pocket money','wallet'],['foodin','Food money','utensils'],['family2','From family','users'],['giftin','Gift','gift'],['refund','Refund','rotate-ccw'],['cashback','Cashback','badge-percent'],['interest','Interest','percent'],['rentin','Rent received','key-round'],['sold','Sold item','tag'],['owed','Paid back','hand-coins'],['otherin','Other','ellipsis']]};
const cat=id=>[...CATS.out,...CATS.in].find(c=>c[0]===id)||[id,'Other','ellipsis'];

/* The user's own choice for a name is remembered under this key and always wins. */
const learnKey=(k,n)=>k+':'+String(n||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
/* A category from a shop's name or a note. Without a name only brands are looked for in the whole
   message, because a bank's own words ("auto debit", "fuel surcharge") would mislead. */
const BRANDS=[['grocery',/blinkit|zepto|instamart|big ?basket|\bd ?mart\b|\blulu\b|supermarket|hypermarket|supply ?co|margin ?free|more retail|reliance (fresh|smart)|jio ?mart|nilgiris|milma/],
 ['food',/swiggy|zomato|restaurant|\bhotel\b|\bcafe\b|bakery|bakers|kitchen|pizza|\bkfc\b|mcdonald|domino|burger|chicking|biriyani|biryani|tea ?shop|starbucks|eatsure/],
 ['fuel',/petrol|\bhpcl\b|\bbpcl\b|indian ?oil|\biocl?\b|nayara|filling station|bharat petroleum|hindustan petroleum|\bfuels?\b(?! surcharge)/],
 ['trip',/makemytrip|goibibo|\boyo\b|air ?india|indigo|airbnb|booking\.com|cleartrip|ixigo/],
 ['travel',/\buber\b|\bola\b|rapido|redbus|ksrtc|irctc|kochi metro|\bmetro\b|fastag|namma yatri/],
 ['recharge',/\bjio|airtel|vodafone|\bvi\b|\bbsnl\b|recharge/],
 ['bills',/\bkseb\b|electricity|water auth|broadband|asianet|kerala ?vision|\bgas\b|indane/],
 ['shop',/amazon|flipkart|myntra|meesho|\bajio\b|nykaa|textiles?|fashion|silks|croma|decathlon|\bzudio\b|\btrends\b/],
 ['health',/pharma|medicals?\b|medplus|hospital|clinic|apollo|\blabs?\b|1mg|netmeds|dental/],
 ['subs',/netflix|spotify|hotstar|youtube|google play|apple\.com|apple services|prime video/],
 ['fun',/bookmyshow|cinemas?|theat(re|er)|\bpvr\b|\binox\b/],['loan',/bajaj fin|muthoot|manappuram|\bemi\b|\bloan\b/]];
const WORDS=[['food',/\b(food|lunch|dinner|breakfast|snacks?|tea|coffee|chaya|juice|meals?|chicken|porotta|shawarma|mandhi)\b|ചായ|ഊണ്|ഭക്ഷണം|ബിരിയാണി/],
 ['grocery',/\b(grocer(y|ies)|vegetables?|fruits?|milk|fish|stores?|provisions?)\b|പച്ചക്കറി|പാൽ|മീൻ/],
 ['fuel',/\bdiesel\b|പെട്രോൾ|ഡീസൽ/],['travel',/\b(bus|taxi|cab|auto|train|parking|toll|ticket)\b|ബസ്|ഓട്ടോ/],
 ['rent',/\b(rent|hostel)\b|വാടക/],['bills',/\b(current bill|water bill|wifi|internet)\b|കറന്റ്/],
 ['health',/\b(medicines?|doctor|tablets?|scan)\b|മരുന്ന്|ഡോക്ടർ/],['study',/\b(school|college|fees?|books?|course|tuition|exam|academy)\b|ഫീസ്/],
 ['shop',/\b(dress|shirt|shoes?|jeans|mobiles?|clothes|footwear)\b/],['care',/\b(salon|saloon|hair ?cut|spa|gym|barber|beauty)\b/],
 ['fun',/\b(movie|film|cinema|game|turf)\b|സിനിമ/],['giftout',/\b(gift|birthday|wedding)\b/],['trip',/\b(trip|tour|flight|resort)\b/],['family',/\b(amma|achan|mom|dad|mother|father|chechi|chettan)\b|അമ്മ|അച്ഛൻ/]];
const INCOME=[['salary',/salary|stipend|ശമ്പളം/],['cashback',/cashback/],['refund',/refund/],['interest',/interest/],['rentin',/\brent\b/],['freelance',/freelance|client/],['giftin',/\bgift\b/],['family2',/\b(amma|achan|mom|dad)\b/]];
function guessCat(k,name,text){
 const n=String(name||'').toLowerCase(),t=n||String(text||'').toLowerCase(),list=k==='in'?INCOME:n?[...BRANDS,...WORDS]:BRANDS;
 return(list.find(r=>r[1].test(t))||[''])[0]}

/* Reads one bank message. Returns null for anything that is not money that has already moved:
   codes, offers, dues, requests, failed payments. Runs in the page and in the iPhone's
   Shortcuts action, so it uses nothing but plain JavaScript. */
function readBankSms(text,learn){
 const t=String(text||'').replace(/[\u00a0\s]+/g,' ').trim(),l=t.toLowerCase();
 if(!t||t.length>1200)return null;
 if(/\botp\b|one[- ]time (pass|pin)|verification code|do not share|password/.test(l)&&!/\b(debited|credited)\b/.test(l))return null;
 if(/\b(fail(ed|ure)|declined|unsuccessful|not (been )?(processed|completed)|could not|insufficient)\b/.test(l))return null;
 if(/\b(will be|to be|would be|shall be|can be|due (on|by|date)|is due|overdue|has requested|requested (money|payment|rs|inr)|collect request|requesting|mandate (is |has been |was )?(success|creat|regist|approv)|pre-?approved|apply now|eligible|congratulations|win |offer|cashback (up ?to|of up)|kyc)/.test(l)&&!/\b(has been|is|was) (debited|credited)\b|\b(sent|received) (rs|inr|₹)/.test(l))return null;
 if(/credit card/.test(l)&&/(payment|credited|received|towards)/.test(l)&&!/\bspent\b/.test(l))return null;   // paying the card bill, already counted
 /* debit or credit: the first word that says so. "debited ...; SHOP credited" is a debit */
 const verbs=[...l.matchAll(/\b(debited|debit|spent|sent|paid|withdrawn|withdrawal|purchase|dr\b|deducted|transferred (?:from|to)|credited|credit(?! card)|received|deposited|cr\b)/g)];
 if(!verbs.length)return null;
 const isIn=/^(cred|rece|depo|cr)/.test(verbs[0][1]);
 /* the amount: the first one that is not a balance or a limit */
 const N='([0-9][0-9,]*(?:\\.[0-9]{1,2})?)';let amt=0;
 for(const m of t.matchAll(new RegExp('(?:rs\\.?|inr|₹)\\s*'+N+'|(?:debited|credited)\\s+(?:by|for|with|of)\\s+'+N,'gi'))){
  if(/(bal(ance)?|limit|lmt|avl|avbl|avail(able)?)[^0-9]{0,16}$/i.test(t.slice(Math.max(0,m.index-24),m.index)))continue;
  amt=Math.round(parseFloat((m[1]||m[2]).replace(/,/g,''))*100)/100;break}
 if(!(amt>0)||amt>1e8)return null;
 const ref=(t.match(/(?:upi|ref(?:erence)?(?:\s*(?:no|number|id))?|refno|rrn|txn(?:\s*id)?|utr|imps|neft)[^0-9a-z]{0,6}(?:[a-z0-9]{2,5}[/:-])?([0-9]{9,16})\b/i)||t.match(/\b([0-9]{12})\b/)||[])[1]||'';
 /* who it went to or came from */
 const E='(?=\\s*(?:\\bon\\b|\\bat\\b [0-9]|\\bvia\\b|\\bref|\\brrn|\\bupi\\b|\\butr|\\bnot (?:you|u)|\\bif not|\\bavl|\\bbal|\\bthru\\b|\\band\\b|\\bcredited\\b|\\bfor upi\\b|\\bby\\b|[.;,()/](?:\\s|$)|[.](?=ref|upi|not|avl|bal|small)|\\(|-\\s|$))',W='([a-z0-9@&\'][a-z0-9@&\'._* -]{1,48}?)';
 const tries=isIn?['(?:from|by) (?:vpa )?'+W+E]
  :['; ?'+W+' credited','cr\\.? to '+W+E,'(?:trf|transfer(?:red)?|paid|sent)? ?\\bto (?:vpa )?'+W+E,'\\bat '+W+E,'\\btowards '+W+E];
 let who='';
 const p=t.match(/upi\/(?:p2[am]|dr|cr)\/[0-9]+\/([^/\n]{2,40}?)(?=\/| not | sms |$)/i);if(p)who=p[1];
 for(const r of tries){if(who)break;for(const m of t.matchAll(new RegExp(r,'gi'))){const w=m[1].trim();
  if(/^(rs\b|inr|your|you|ur|a\/?c|acct?|account|the|bank|block|report|call|sms|avoid|dispute|[a-z]{2,8} bank)\b/i.test(w)||/^[0-9x* .-]+$/i.test(w)&&!/[a-wyz]/i.test(w))continue;who=w;break}}
 who=who.split('@')[0].replace(/[._*-]+/g,' ').replace(/\s+/g,' ').trim();
 if(/^[0-9 ]+$/.test(who))who='';
 if(who&&(who===who.toUpperCase()||who===who.toLowerCase()))who=who.toLowerCase().replace(/(^|\s)[a-z]/g,c=>c.toUpperCase());
 const kind=isIn?'in':'out',c=learn&&learn[learnKey(kind,who)]
  ||(isIn?/refund|revers/.test(l)?'refund':/salary/.test(l)?'salary':/cashback/.test(l)?'cashback':/interest|int\.? ?pd/.test(l)?'interest':'otherin':guessCat(kind,who,l)||'otherout');
 /* the same message, or two messages about one payment, give the same key */
 let h=5381;for(const ch of l)h=(h*33^ch.charCodeAt(0))>>>0;
 return{k:kind,amt,c,n:who.slice(0,40),key:ref?'r'+ref+(isIn?'i':'o'):'h'+h.toString(36)};
}

/* ---------- the week ---------- */
const dayStr=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const plusDays=(s,n)=>{const[y,m,d]=s.split('-').map(Number);return dayStr(new Date(y,m-1,d+n))};
const weekStart=s=>{const[y,m,d]=s.split('-').map(Number);return plusDays(s,-(new Date(y,m-1,d).getDay()+6)%7)};
/* rows are income and expenses only. A week that is still running is compared with the same days of the week before. */
function weekSum(rows,mon,today){
 const end=plusDays(mon,6),upto=today<end?today:end,r2=n=>Math.round(n*100)/100;
 const take=(a,b,k)=>rows.filter(r=>r.k===k&&r.d>=a&&r.d<=b),add=l=>r2(l.reduce((s,r)=>s+r.amt,0));
 const group=l=>{const o={};l.forEach(r=>o[r.c]=r2((o[r.c]||0)+r.amt));return o};
 const now=take(mon,upto,'out'),old=take(plusDays(mon,-7),plusDays(upto,-7),'out'),a=group(now),b=group(old);
 const days=new Set(now.map(r=>r.d));let quiet=0,n=0;for(let d=mon;d<=upto;d=plusDays(d,1)){n++;if(!days.has(d))quiet++}
 return{mon,end,upto,running:upto<end,spent:add(now),count:now.length,income:add(take(mon,upto,'in')),before:add(old),had:old.length>0,quiet,days:n,
  by:Object.entries(a).sort((x,y)=>y[1]-x[1]),big:[...now].sort((x,y)=>y.amt-x.amt)[0]||null,
  rise:Object.keys(a).filter(c=>b[c]).map(c=>[c,r2(a[c]-b[c])]).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1])[0]||null}}

/* ---------- notifications ----------
   docs is everything saved, waiting is payments read from messages that the page has not taken yet.
   "later" replaces everything planned before; "alerts" are for now, each sent only once. */
function kaashPlan(docs,waiting,ms){
 const now=new Date(ms),today=dayStr(now),month=today.slice(0,7),main=docs.main||{},mute=main.mute||{},rows=[],ids=new Set(),later=[],alerts=[];
 const rs=n=>'₹'+(Math.round(n*100)/100).toLocaleString('en-IN',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
 const at=(s,h)=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,h).getTime()};
 for(const k in docs)if(/^m\d{6}$/.test(k))for(const id in docs[k].items||{}){ids.add(id);const t=docs[k].items[id];if(t&&t.amt>0&&(t.k==='in'||t.k==='out'))rows.push(t)}
 for(const w of waiting||[])if(![...ids].some(id=>id.endsWith('-s'+w.key)))rows.push({...w,d:dayStr(new Date(w.at))});
 if(!mute.week){
  let sun=plusDays(weekStart(today),6);if(at(sun,20)<=ms)sun=plusDays(sun,7);
  const w=weekSum(rows,plusDays(sun,-6),sun),df=w.spent-w.before;
  later.push({id:'plan-week-'+sun,at:at(sun,20),open:'week:'+w.mon,title:w.spent?`You spent ${rs(w.spent)} this week`:'Your week in Kaash',
   body:w.spent?(w.had?df?`${rs(Math.abs(df))} ${df>0?'more':'less'} than last week. `:'Same as last week. ':'')+`Most went to ${cat(w.by[0][0])[1]}, ${rs(w.by[0][1])}.`:'No expenses were added this week. Add any you missed?'});
  for(let i=1;i<4;i++){const s=plusDays(sun,7*i);later.push({id:'plan-week-'+s,at:at(s,20),open:'week:'+plusDays(s,-6),title:'Your week in Kaash',body:'Open Kaash to see how this week went.'})}}
 if(!mute.bills)for(const id in main.bills||{}){const b=main.bills[id];if(!b||!(b.amt>0))continue;
  for(let i=0;i<2;i++){const f=new Date(now.getFullYear(),now.getMonth()+i,1),k=dayStr(f).slice(0,7);if(b.from&&b.from>k)continue;
   const tid=((main.paid||{})[k]||{})[id],alive=tid&&ids.has(tid)&&(docs[tid.split('-')[0]].items||{})[tid];if(alive)continue;
   const due=k+'-'+String(Math.min(+b.day||1,new Date(f.getFullYear(),f.getMonth()+1,0).getDate())).padStart(2,'0'),eve=at(plusDays(due,-1),10),when=eve>ms?eve:at(due,9);
   if(when>ms)later.push({id:'plan-bill-'+id+'-'+k,at:when,open:'home',title:`${b.n} is due ${when===eve?'tomorrow':'today'}`,body:`${rs(b.amt)}. After paying it, tap Pay in Kaash.`})}}
 /* freelance work: one reminder for each delivery day */
 if(!mute.work){const by={};for(const k in docs)if(/^f\d{6}$/.test(k))for(const id in docs[k].items||{}){const t=docs[k].items[id];if(t&&t.st&&t.by)(by[t.by]||(by[t.by]=[])).push(t)}
  for(const d in by){const eve=at(plusDays(d,-1),10),when=eve>ms?eve:at(d,9),l=by[d],t=l[0],name=x=>x.w||'Freelance work',day=when===eve?'tomorrow':'today';if(when<=ms)continue;
   later.push({id:'plan-work-'+d,at:when,open:'freelance',title:l.length>1?`${l.length} jobs to deliver ${day}`:`${name(t)} is to be delivered ${day}`,
    body:l.length>1?l.slice(0,4).map(x=>name(x)+(x.n?` for ${x.n}`:'')).join(', ')+'.':[t.n&&`For ${t.n}`,t.amt>0&&rs(t.amt)].filter(Boolean).join(', ')||'Open Kaash to see the details.'})}}
 if(!mute.budget){const out=rows.filter(r=>r.k==='out'&&r.d.startsWith(month)),left=new Date(now.getFullYear(),now.getMonth()+1,0).getDate()-now.getDate();
  const look=(key,name,cap,spent)=>{if(!(cap>0)||spent<cap*.8)return;const full=spent>=cap,id=n=>`${month}-${key}-${cap}-${n}`;
   alerts.push({id:id(full?100:80),also:[id(80)],open:'activity',title:full?`${name} budget used up`:`${Math.floor(spent/cap*100)}% of your ${name.toLowerCase()} budget used`,
    body:full?`${rs(spent)} spent of ${rs(cap)} this month.`:`${rs(cap-spent)} left${left?` for ${left} more day${left>1?'s':''}`:''} this month.`})};
  const add=l=>l.reduce((s,r)=>s+r.amt,0);look('all','Monthly',+main.budget||0,add(out));
  for(const c in main.caps||{})look(c,cat(c)[1],+main.caps[c]||0,add(out.filter(r=>r.c===c)))}
 return{later:later.filter(x=>x.at>ms).sort((a,b)=>a.at-b.at).slice(0,40),alerts}}
/* One message for KaashApp.swift: the payment, its category's name included. */
function kaashSms(text,docs){const r=readBankSms(text,(docs.main||{}).learn);return r&&{...r,label:r.c==='otherout'||r.c==='otherin'?'':cat(r.c)[1]}}
