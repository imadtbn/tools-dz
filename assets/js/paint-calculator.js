(() => {
  'use strict';
  const form=document.getElementById('paint-form');
  if(!form)return;
  const $=id=>document.getElementById(id);
  const fmt=(value,digits=2)=>new Intl.NumberFormat('ar-DZ',{minimumFractionDigits:0,maximumFractionDigits:digits}).format(value);
  const money=value=>new Intl.NumberFormat('ar-DZ',{maximumFractionDigits:0}).format(value);
  const defaults={matte:10,satin:11,gloss:12,exterior:8};
  let last=null;
  const show=(id,visible)=>{$(id).hidden=!visible;};
  const numeric=(id,label,min,max,integer=false)=>{
    const value=Number($(id).value);
    if(!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isInteger(value)))throw new Error(label+' يجب أن تكون بين '+min+' و'+max+'.');
    return value;
  };
  const areaSummary=()=>{
    if(!last)return '';
    const lines=[
      'نتيجة حاسبة كمية الدهان - Tools DZ',
      'مساحة الجدران: '+fmt(last.wallArea)+' م²',
      'مساحة الفتحات: '+fmt(last.openingsArea)+' م²',
      'مساحة السقف: '+fmt(last.ceilingArea)+' م²',
      'صافي المساحة: '+fmt(last.netArea)+' م²',
      'كمية الدهان مع الاحتياط: '+fmt(last.litres)+' لتر',
      'العبوات المطلوبة: '+last.cans+' × '+fmt(last.canSize)+' لتر',
      'إجمالي كمية الشراء: '+fmt(last.purchaseLitres)+' لتر'
    ];
    if(last.primerLitres>0)lines.push('كمية طبقة الأساس: '+fmt(last.primerLitres)+' لتر');
    if(last.cost!==null)lines.push('التكلفة التقديرية: '+money(last.cost)+' دج');
    lines.push('التقدير يعتمد على معدل التغطية المدخل ولا يغني عن تعليمات الشركة المصنعة.');
    return lines.join('\n');
  };
  const updateType=()=>{
    const type=$('paint-type').value;
    if(defaults[type])$('paint-coverage').value=defaults[type];
    $('paint-coverage').readOnly=type!=='custom';
    $('paint-coverage').setAttribute('aria-readonly',String(type!=='custom'));
  };
  $('paint-type').addEventListener('change',updateType);
  const syncLayout=()=>{
    const manual=$('paint-layout').value==='manual';
    show('paint-room-fields',!manual);
    show('paint-manual-fields',manual);
    $('paint-length').required=!manual;
    $('paint-width').required=!manual;
    $('paint-wall-length').required=manual;
    show('paint-manual-ceiling-wrap',manual&&$('paint-ceiling').checked);
  };
  $('paint-layout').addEventListener('change',syncLayout);
  $('paint-ceiling').addEventListener('change',()=>show('paint-manual-ceiling-wrap',$('paint-layout').value==='manual'&&$('paint-ceiling').checked));
  $('paint-primer').addEventListener('change',()=>show('paint-primer-fields',$('paint-primer').checked));
  $('paint-can-size').addEventListener('change',()=>show('paint-custom-can-wrap',$('paint-can-size').value==='custom'));
  form.addEventListener('reset',()=>setTimeout(()=>{
    $('paint-layout').value='room';
    show('paint-room-fields',true);show('paint-manual-fields',false);show('paint-manual-ceiling-wrap',false);
    show('paint-primer-fields',false);show('paint-custom-can-wrap',false);
    $('paint-length').required=true;$('paint-width').required=true;$('paint-wall-length').required=false;
    updateType();show('paint-results',false);show('paint-error',false);
    $('paint-cost-card').hidden=true;last=null;
  },0));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    show('paint-error',false);
    try{
      const manual=$('paint-layout').value==='manual';
      const height=numeric(manual?'paint-manual-height':'paint-height','ارتفاع الجدار',.5,20);
      let wallLength;
      if(manual)wallLength=numeric('paint-wall-length','مجموع أطوال الجدران',.1,10000);
      else{
        const length=numeric('paint-length','طول الغرفة',.1,500);
        const width=numeric('paint-width','عرض الغرفة',.1,500);
        wallLength=2*(length+width);
      }
      const wallArea=wallLength*height;
      const doors=numeric('paint-doors','عدد الأبواب',0,100,true);
      const doorArea=numeric('paint-door-area','مساحة الباب الواحد',0,20);
      const windows=numeric('paint-windows','عدد النوافذ',0,100,true);
      const windowArea=numeric('paint-window-area','مساحة النافذة الواحدة',0,20);
      const openingsArea=doors*doorArea+windows*windowArea;
      const ceilingArea=$('paint-ceiling').checked?(manual?numeric('paint-manual-ceiling-area','مساحة السقف',0,100000):numeric('paint-length','طول الغرفة',.1,500)*numeric('paint-width','عرض الغرفة',.1,500)):0;
      if(openingsArea>wallArea)throw new Error('مساحة الأبواب والنوافذ أكبر من مساحة الجدران. راجع الأعداد والمساحات.');
      const netArea=Math.max(0,wallArea-openingsArea+ceilingArea);
      if(netArea<=0)throw new Error('صافي مساحة الطلاء يساوي صفرًا؛ تحقق من القياسات.');
      const coats=numeric('paint-coats','عدد طبقات الدهان',1,4,true);
      const coverage=numeric('paint-coverage','معدل التغطية',.1,100);
      const waste=numeric('paint-waste','نسبة الاحتياط',0,50);
      const canSize=$('paint-can-size').value==='custom'?numeric('paint-custom-can','سعة العبوة',.1,1000):Number($('paint-can-size').value);
      const baseLitres=netArea*coats/coverage;
      const litres=baseLitres*(1+waste/100);
      const cans=Math.ceil(litres/canSize);
      const purchaseLitres=cans*canSize;
      const priceRaw=$('paint-can-price').value.trim();
      const cost=priceRaw===''?null:cans*numeric('paint-can-price','سعر العبوة',0,100000000);
      let primerLitres=0;
      if($('paint-primer').checked){
        const primerCoverage=numeric('paint-primer-coverage','تغطية طبقة الأساس',.1,100);
        const primerCoats=numeric('paint-primer-coats','عدد طبقات الأساس',1,2,true);
        primerLitres=netArea*primerCoats/primerCoverage*(1+waste/100);
      }
      last={wallArea,openingsArea,ceilingArea,netArea,baseLitres,litres,cans,canSize,purchaseLitres,cost,primerLitres};
      $('paint-litres').textContent=fmt(litres);
      $('paint-purchase-litres').textContent=fmt(purchaseLitres);
      $('paint-wall-area').textContent=fmt(wallArea);
      $('paint-openings-area').textContent=fmt(openingsArea);
      $('paint-ceiling-area-result').textContent=fmt(ceilingArea);
      $('paint-net-area').textContent=fmt(netArea);
      $('paint-can-count').textContent=String(cans);
      $('paint-base-litres').textContent=fmt(baseLitres);
      $('paint-cost-card').hidden=cost===null;
      if(cost!==null)$('paint-cost').textContent=money(cost);
      $('paint-primer-result').hidden=primerLitres===0;
      if(primerLitres>0)$('paint-primer-litres').textContent=fmt(primerLitres);
      $('paint-formula').textContent='('+fmt(netArea)+' م² × '+coats+' طبقات ÷ '+fmt(coverage)+' م²/لتر) + احتياط '+waste+'% = '+fmt(litres)+' لتر.';
      $('paint-feedback').textContent='';
      show('paint-results',true);
      $('paint-results').scrollIntoView({behavior:'smooth',block:'nearest'});
    }catch(error){
      $('paint-error').textContent=error.message;
      show('paint-error',true);
      show('paint-results',false);
    }
  });
  $('paint-copy').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(areaSummary());$('paint-feedback').textContent='تم نسخ النتائج.';}
    catch{$('paint-feedback').textContent='تعذر النسخ تلقائيًا في هذا المتصفح.';}
  });
  $('paint-share').addEventListener('click',async()=>{
    const text=areaSummary();
    if(navigator.share){try{await navigator.share({title:'نتيجة حاسبة كمية الدهان',text,url:location.href});}catch(error){if(error.name!=='AbortError')$('paint-feedback').textContent='تعذرت المشاركة.';}}
    else{try{await navigator.clipboard.writeText(text+'\n'+location.href);$('paint-feedback').textContent='تم نسخ النتائج والرابط.';}catch{$('paint-feedback').textContent='المشاركة غير مدعومة في هذا المتصفح.';}}
  });
  $('paint-print').addEventListener('click',()=>window.print());
  updateType();
})();
