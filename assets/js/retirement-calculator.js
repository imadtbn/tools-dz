(() => {
'use strict';
const form=document.getElementById('retirement-form');if(!form)return;
const $=id=>document.getElementById(id),fmt=new Intl.NumberFormat('fr-DZ',{maximumFractionDigits:0}),money=n=>fmt.format(Math.round(n))+' دج';
const result=$('retirement-result'),error=$('retirement-error');
form.addEventListener('submit',event=>{
event.preventDefault();error.hidden=true;
const salary=Number($('reference-salary').value),years=Number($('work-years').value);
if(!Number.isFinite(salary)||salary<=0||salary>100000000){error.textContent='أدخل أجراً مرجعياً صحيحاً أكبر من صفر.';error.hidden=false;result.hidden=true;return;}
if(!Number.isInteger(years)||years<1||years>60){error.textContent='أدخل عدد سنوات صحيحاً بين 1 و60 سنة.';error.hidden=false;result.hidden=true;return;}
const rate=Math.min(years*2.5,80),calculated=salary*rate/100,eligible=years>=15,minimumApplied=eligible&&calculated<24000,pension=eligible?Math.max(calculated,24000):calculated;
$('pension-amount').textContent=money(pension);$('pension-rate').textContent=rate.toLocaleString('ar-DZ')+'%';$('calculated-amount').textContent=money(calculated);$('shown-salary').textContent=money(salary);$('shown-years').textContent=years.toLocaleString('ar-DZ')+' سنة';$('formula-text').textContent=money(salary)+' × '+rate.toLocaleString('ar-DZ')+'% = '+money(calculated);
$('minimum-note').hidden=!minimumApplied;$('minimum-note').textContent=minimumApplied?'تم رفع الناتج الحسابي إلى الحد الأدنى المرجعي للمعاش في 2026 (24,000 دج)، لكون مدة العمل المدخلة 15 سنة أو أكثر.':'';
$('eligibility-note').hidden=eligible;$('eligibility-note').textContent=eligible?'':'تنبيه: مدة الاشتراك المدخلة أقل من 15 سنة؛ هذه نتيجة حسابية فقط ولا تثبت استحقاق معاش التقاعد. منحة التقاعد لها شروط مستقلة، منها السن ومدة الاشتراك.';
result.hidden=false;
});
$('retirement-reset').addEventListener('click',()=>{form.reset();result.hidden=true;error.hidden=true;$('reference-salary').focus();});
})();