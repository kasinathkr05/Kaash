const f=new Function(require('fs').readFileSync(require('./paths.cjs').rules,'utf8')+';return readBankSms')();
const T=[ // made-up numbers in the shapes banks use
['Sent Rs.250.00\nFrom HDFC Bank A/C *1234\nTo SWIGGY\nOn 23/12/26\nRef 635712345678\nNot You?\nCall 18002586161/SMS BLOCK UPI to 7308080808','out',250,'Swiggy','food'],
['ICICI Bank Acct XX123 debited for Rs 1,240.00 on 23-Dec-26; LULU HYPERMARKET credited. UPI:635712345679. Call 18002662 for dispute. SMS BLOCK 123 to 9215676766.','out',1240,'Lulu Hypermarket','grocery'],
['Dear UPI user A/C X1234 debited by 150.0 on date 23Dec26 trf to RAMESH K Refno 635712345680. If not u? call 1800111109. -SBI','out',150,'Ramesh K','otherout'],
['Rs 90.00 debited via UPI on 23-12-2026 12:01:44 to VPA abcstores@okaxis.Ref No 635712345681.Small txns?Use UPI Lite!-Federal Bank','out',90,'Abcstores','otherout'],
['INR 500.00 debited\nA/c no. XX1234\n23-12-26, 10:00:00\nUPI/P2M/635712345682/INDIAN OIL\nNot you? SMS BLOCKUPI Cust ID to 919951860002\nAxis Bank','out',500,'Indian Oil','fuel'],
['An amount of INR 200.00 has been DEBITED to your account XXX123 on 23/12/2026. Total Avail.bal INR 1,234.00.- Canara Bank','out',200,'','otherout'],
['Sent Rs.100.00 from Kotak Bank AC X1234 to teashop@ybl on 23-12-26.UPI Ref 635712345683. Not you, https://kotak.com/KBANKT/Fraud','out',100,'Teashop','food'],
['Rs.200.00 Dr. from A/C XXXXXX1234 and Cr. to jiomobility@ybl. Ref:635712345684. AvlBal:Rs500.00(2026:12:23 10:10:10). Not you? Call 18005700-BOB','out',200,'Jiomobility','recharge'],
['Received Rs.2000.00 in your Kotak Bank AC X1234 from anu.k@okicici on 23-12-26.UPI Ref:635712345685.','in',2000,'Anu K','otherin'],
['Dear SBI User, your A/c X1234-credited by Rs.32000 on 23Dec26 transfer from ACME PVT LTD Ref No 635712345686 -SBI','in',32000,'Acme Pvt Ltd','otherin'],
['Credit Alert!\nRs.500.00 credited to HDFC Bank A/c XX1234 on 23-12-26 from VPA friend1@ybl (UPI 635712345687)','in',500,'Friend1','otherin'],
['Dear Customer, Acct XX123 is credited with Rs 75.00 on 23-Dec-26 from MEERA S. UPI:635712345688-ICICI Bank.','in',75,'Meera S','otherin'],
['UPI debit:Rs.60.00,A/c X1234,23-12-26 11:00:00 RRN:635712345689.Bal:Rs.900.10.Not you?call 18004251809-South Indian Bank','out',60,'','otherout'],
['Your a/c XX1234 is credited with Rs 340.00 towards refund from AMAZON on 23-12-26. Ref 635712345690','in',340,'Amazon','refund'],
['Rs.1500 withdrawn from A/c XX1234 at SBI ATM KOCHI on 23-12-26. Avl Bal Rs 2,300.55','out',1500,null,'otherout'],
['Rs.899 spent on your HDFC Bank Credit Card XX12 at NETFLIX on 23-12-26. Avl limit Rs 50,000','out',899,'Netflix','subs'],
['Your OTP for txn of Rs 500.00 at AMAZON is 123456. Do not share it with anyone.'],
['123456 is OTP to debit Rs 200 from your account. Do not share.'],
['Congratulations! You are eligible for a pre-approved loan of Rs 5,00,000. Apply now. T&C'],
['Rs 299 will be debited from your A/c XX1234 on 25-12-26 for Netflix mandate. Maintain balance.'],
['ANU has requested Rs 500.00 from you on Google Pay. On approving, Rs 500 will be debited from your account.'],
['Your UPI transaction of Rs 100.00 to abc@ybl has failed. Any amount debited will be refunded in 3 days.'],
['Payment of Rs 3,000 received towards your HDFC Bank Credit Card XX12 on 23-12-26.'],
['Get cashback up to Rs 100 on your next recharge! Pay using super.money'],
['Your electricity bill of Rs 900 is due on 28-12-26. Pay now to avoid late fee.'],
['Your account balance is Rs 1,200.00 as on 23-12-26.'],['Hi, are you coming today?'],[''],
];let bad=0;
for(const[t,k,a,n,c]of T){const r=f(t),ok=k?r&&r.k===k&&r.amt===a&&(n===null||r.n===n)&&r.c===c:r===null;if(!ok){bad++;console.log('FAIL',JSON.stringify(t.slice(0,60)),JSON.stringify(r),'expected',k,a,n,c)}}
const A=f(T[0][0]),B=f('Rs 250 paid to SWIGGY via UPI. UPI Ref 635712345678');if(A.key!==B?.key){bad++;console.log('FAIL two messages, one payment',A,B)}
if(f(T[0][0]).key!==f(T[0][0]+' ').key)bad++,console.log('FAIL repeat');
console.log(bad?bad+' FAIL':'ok   all '+T.length+' messages');
