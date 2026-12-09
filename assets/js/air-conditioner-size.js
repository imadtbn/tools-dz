(() => {
  'use strict';
  const form=document.getElementById('acs-form');
  if(!form)return;
  const $=id=>document.getElementById(id);
  const numberFormat=value=>new Intl.NumberFormat('ar-DZ',{maximumFractionDigits:0}).format(value);
  const decimalFormat=value=>new Intl.NumberFormat('ar-DZ',{maximumFractionDigits:2}).format(value);
  const standardSizes=[9000,12000,18000,24000,30000,36000,48000,60000];
  let latestResult=null;
  const getRecommendedSize=btu=>standardSizes.find(size=>size>=btu)||Math.ceil(btu/6000)*6000;
  const buildSummary=()=> {
    if(!latestResult)return '';
    return [
      'نتيجة حاسبة حجم المكيف - Tools DZ',
      'مساحة الغرفة: '+decimalFormat(latestResult.area)+' م²',
      'قدرة التبريد المطلوبة: '+numberFormat(latestResult.required)+' BTU/h',
      'مقاس المكيف المقترح: '+numberFormat(latestResult.recommended)+' BTU/h',
      'القدرة: '+decimalFormat(latestResult.tons)+' طن، '+decimalFormat(latestResult.kw)+' kW',
      'النتيجة تقديرية وليست بديلاً عن حساب فني لحمل التبريد.'
    ].join('\n');
  };
  const showFeedback=message=>{$('acs-feedback').textContent=message;};
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const length=Number($('acs-length').value);
    const width=Number($('acs-width').value);
    const people=Number($('acs-people').value);
    const exposure=Number($('acs-exposure').value);
    const kitchen=$('acs-kitchen').checked;
    const error=$('acs-error');
    error.hidden=true;
    if(!Number.isFinite(length)||length<1||length>100||!Number.isFinite(width)||width<1||width>100){
      error.textContent='أدخل طولًا وعرضًا بين 1 و100 متر.';
      error.hidden=false;
      return;
    }
    if(!Number.isInteger(people)||people<1||people>30){
      error.textContent='أدخل عدد أشخاص صحيحًا بين 1 و30.';
      error.hidden=false;
      return;
    }
    const area=length*width;
    if(area>10000){
      error.textContent='المساحة كبيرة جدًا لهذه الحاسبة؛ قسّم المكان إلى مناطق مستقلة.';
      error.hidden=false;
      return;
    }
    const base=area*700*exposure;
    const occupancy=Math.max(0,people-2)*600;
    const kitchenLoad=kitchen?4000:0;
    const required=Math.max(9000,Math.round((base+occupancy+kitchenLoad)/100)*100);
    const recommended=getRecommendedSize(required);
    latestResult={area,required,recommended,tons:required/12000,kw:required/3412.142};
    $('acs-recommended').textContent=numberFormat(recommended);
    $('acs-required').textContent=numberFormat(required);
    $('acs-area').textContent=decimalFormat(area);
    $('acs-tons').textContent=decimalFormat(required/12000);
    $('acs-kw').textContent=decimalFormat(required/3412.142);
    $('acs-size-note').textContent=recommended>required?'تم تقريب السعة إلى المقاس القياسي الأعلى المتاح في القائمة.':'هذا تقدير أولي؛ تحقق من ظروف الغرفة الفعلية قبل الشراء.';
    $('acs-result').hidden=false;
    showFeedback('');
  });
  $('acs-copy').addEventListener('click',async()=>{
    const text=buildSummary();
    try{await navigator.clipboard.writeText(text);showFeedback('تم نسخ النتيجة.');}
    catch{showFeedback('تعذر النسخ تلقائيًا؛ استخدم خيار المشاركة أو الطباعة.');}
  });
  $('acs-share').addEventListener('click',async()=>{
    const text=buildSummary();
    if(navigator.share){try{await navigator.share({title:'نتيجة حاسبة حجم المكيف',text,url:location.href});}catch(error){if(error.name!=='AbortError')showFeedback('تعذرت المشاركة من هذا المتصفح.');}}
    else{try{await navigator.clipboard.writeText(text+'\n'+location.href);showFeedback('تم نسخ النتيجة والرابط.');}catch{showFeedback('المشاركة غير مدعومة في هذا المتصفح.');}}
  });
  $('acs-print').addEventListener('click',()=>window.print());
})();
