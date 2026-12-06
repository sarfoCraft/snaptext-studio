(function(){
'use strict';
const B=10000n;
function decimal(raw,max=10000000n){
  const str=String(raw).trim().replace(/^\./,'0.');
  if(!/^\d+(?:\.\d{1,2})?$/.test(str))throw Error('Enter non-negative numbers with at most two decimal places.');
  const [whole,frac='']=str.split('.');const v=BigInt(whole)*100n+BigInt(frac.padEnd(2,'0'));
  if(v>max*100n)throw Error('A value exceeds its allowed maximum.');return v;
}
function whole(raw,min,max){if(!/^\d+$/.test(String(raw)))throw Error('Enter a whole number.');const v=BigInt(raw);if(v<min||v>max)throw Error('Enter a whole number in the allowed range.');return v;}
const round=(n,d)=>{if(d<=0n)throw Error('Division by zero.');return (n+d/2n)/d;};
const ceil=(n,d)=>(n+d-1n)/d;
const result=(label,value,emphasis=false,kind='money')=>({label,value,emphasis,kind});
function calculate(slug,v){
 const m=k=>decimal(v[k]), p=k=>decimal(v[k],100n), i=(k,min,max)=>whole(v[k],min,max);
 let rows=[],note='';
 switch(slug){
 case 'sales-tax-calculator':case 'vat-calculator':case 'gst-calculator':{
 const amount=m('amount'),rate=p('rate')+(slug==='sales-tax-calculator'?p('extra')+p('extra2'):0n);
 if(rate>B)throw Error('Combined tax rate must not exceed 100%.');
 const inclusive=v.mode==='inclusive',net=inclusive?round(amount*B,B+rate):amount,tax=inclusive?amount-net:round(net*rate,B),total=net+tax;
 const label=slug==='vat-calculator'?'VAT':slug==='gst-calculator'?'GST':'Sales tax';
 rows=[result('Pre-tax amount',net),result('Tax rate',rate,false,'percent'),result(label,tax)];
 if(slug==='gst-calculator'&&v.split==='two'){const a=tax/2n;rows.push(result('Component 1',a),result('Component 2',tax-a));}
 rows.push(result('Total including tax',total,true));note='Tax rounded to cents; rates are illustrative or supplied by you.';break;}
 case 'invoice-discount-calculator':{
 const amount=m('amount');let d1,d2=0n;
 if(v.method==='fixed'){d1=m('fixed');if(d1>amount)throw Error('Fixed discount cannot exceed the subtotal.');}
 else {d1=round(amount*p('rate'),B);d2=round((amount-d1)*p('second'),B);}
 const net=amount-d1-d2,tax=round(net*p('tax'),B);
 rows=[result('Original subtotal',amount),result('First or fixed discount',d1),result('Second discount',d2),result('Total savings',d1+d2),result('After discounts',net),result('Tax',tax),result('Final total',net+tax,true)];note='Sequential discounts are rounded individually; tax is applied after discounts.';break;}
 case 'late-payment-fee-calculator':{
 const amount=m('amount'),days=i('days',0n,36500n);let fee=0n;
 if(days>0n&&amount>0n){if(v.method==='fixed')fee=m('fixed');else if(v.method==='percent')fee=round(amount*p('rate'),B);else fee=round(amount*p('rate')*days,B*365n);}
 rows=[result('Overdue principal',amount),result('Days overdue',days,false,'integer'),result('Estimated fee',fee,true),result('Principal plus fee',amount+fee)];note='Arithmetic estimate only. Check the agreed terms and applicable law before charging a fee.';break;}
 case 'invoice-balance-calculator':{
 const amount=m('amount'),paid=m('paid'),credit=m('credit'),charges=m('charges'),refund=m('refund');if(refund>paid)throw Error('Refunded payments cannot exceed payments received.');const adjusted=amount+charges-credit,netPaid=paid-refund,balance=adjusted-netPaid;
 rows=[result('Adjusted invoice amount',adjusted),result('Net payments received',netPaid),result(balance<0n?'Credit / overpayment':'Outstanding balance',balance<0n?-balance:balance,true)];note='Credits reduce the invoice; refunds reverse received payments.';break;}
 case 'partial-payment-calculator':{
 const amount=m('amount'),paid=m('paid'),n=i('count',1n,120n);if(paid>amount)throw Error('Deposit cannot exceed total due.');const balance=amount-paid,low=balance/n,extra=balance%n;
 rows=[result('Remaining balance',balance,true)];if(extra>0n)rows.push(result(`${extra} installment${extra===1n?'':'s'} (each)`,low+1n));if(n-extra>0n)rows.push(result(`${n-extra} installment${n-extra===1n?'':'s'} (each)`,low));rows.push(result('Total of remaining installments',balance));note='Any extra cents are assigned to the earliest installments. No interest or fees included.';break;}
 case 'freelance-hourly-rate-calculator':{
 const cost=m('income')+m('expenses'),hours=i('hours',1n,8760n),margin=p('margin');if(margin>=B)throw Error('Margin must be less than 100%.');const breakeven=ceil(cost,hours),rate=ceil(cost*B,hours*(B-margin));
 rows=[result('Annual required costs',cost),result('Break-even hourly rate',breakeven),result('Target hourly rate',rate,true),result('Projected annual revenue at target rate',rate*hours)];note='Hourly rates round up to the nearest cent. This is a planning estimate, not a market or tax calculation.';break;}
 default:throw Error('Unknown calculator.');}
 return {rows,note};
}
if(typeof module!=='undefined'&&module.exports)module.exports={calculate,decimal,round};
if(typeof document==='undefined')return;
const form=document.querySelector('#calc-form');if(!form)return;
const output=document.querySelector('#calc-results'),error=document.querySelector('#calc-error');
function sync(){const slug=form.dataset.calculator,method=form.querySelector('#calc-method')?.value;const show=(name,visible)=>{const label=form.querySelector(`[data-field="${name}"]`);if(label){label.hidden=!visible;label.querySelector('input,select').disabled=!visible;}};if(slug==='invoice-discount-calculator'){show('rate',method==='percent');show('second',method==='percent');show('fixed',method==='fixed');}if(slug==='late-payment-fee-calculator'){show('rate',method!=='fixed');show('fixed',method==='fixed');}}
function render(){sync();output.replaceChildren();error.textContent='';try{if(!form.checkValidity())throw Error('Complete the fields using the allowed ranges.');const v={};for(const el of form.querySelectorAll('input,select'))v[el.id.replace('calc-','')]=el.value;const res=calculate(form.dataset.calculator,v);const fmt=new Intl.NumberFormat('en-US',{style:'currency',currency:v.currency,minimumFractionDigits:2,maximumFractionDigits:2});for(const x of res.rows){const div=document.createElement('div');div.className='inv-total-row'+(x.emphasis?' calc-emphasis':'');const label=document.createElement('span');label.textContent=x.label;const value=document.createElement('strong');value.dataset.value=String(x.value);value.textContent=x.kind==='money'?fmt.format(Number(x.value)/100):x.kind==='percent'?`${Number(x.value)/100}%`:String(x.value);div.append(label,value);output.append(div);}const note=document.createElement('p');note.className='calc-note';note.textContent=res.note;output.append(note);}catch(e){error.textContent=e.message;const p=document.createElement('p');p.textContent='Correct the inputs to see results.';output.append(p);}}
form.addEventListener('input',render);form.addEventListener('change',render);form.addEventListener('submit',e=>{e.preventDefault();render();});form.addEventListener('reset',()=>setTimeout(render,0));render();
})();
