(() => {
  'use strict';
  const form=document.getElementById('tiles-form');
  if(!form)return;
  const $=id=>document.getElementById(id);
  const fmt=(value,digits=2)=>new Intl.NumberFormat('ar-DZ',{minimumFractionDigits:0,maximumFractionDigits:digits}).format(value);
  const money=value=>new Intl.NumberFormat('ar-DZ',{maximumFractionDigits:0}).format(value);
  let last=null;
  const show=(id,visible)=>{$(id).hidden=!visible;};
  const summary=()=>{
    if(!last)return '';
    const lines=[
      'نتيجة حاسبة البلاط - Tools DZ',
      'مساحة الأرضية: '+fmt(last.area)+' م²',
      'مقاس البلاطة: '+fmt(Number($('tiles-size-width').value),1)+' × '+fmt(Number($('tiles-size-length').value),1)+' سم',
      'مساحة البلاطة الواحدة: '+fmt(last.tileArea,4)+' م²',
      'البلاط الأساسي: '+last.baseTiles+' بلاطة',
      'الهدر الإضافي: '+last.extraTiles+' بلاطة ('+last.waste+'%)',
      'إجمالي البلاط المطلوب: '+last.totalTiles+' بلاطة'
    ];
    if(last.boxes!==null)lines.push('عدد الكراتين: '+last.boxes+' كرتونة ('+last.tilesPerBox+' بلاطات في الكرتونة)');
    lines.push('المساحة المشتراة: '+fmt(last.purchaseArea)+' م²');
    if(last.cost!==null)lines.push('التكلفة التقديرية: '+money(last.cost)+' دج');
    lines.push('النتيجة تقديرية ويجب مراجعة قياسات الموقع وبيانات العبوة.');
    return lines.join('\n');
  };
  const presets=[...document.querySelectorAll('.tiles-preset')];
  const setPreset=(button)=>{
    presets.forEach(item=>{const active=item===button;item.classList.toggle('is-active',active);item.setAttribute('aria-pressed',String(active));});
    if(button.dataset.custom==='true')return;
    $('tiles-size-width').value=button.dataset.width;
    $('tiles-size-length').value=button.dataset.length;
  };
  presets.forEach(button=>button.addEventListener('click',()=>setPreset(button)));
  [$('tiles-size-width'),$('tiles-size-length')].forEach(input=>input.addEventListener('input',()=>{
    presets.forEach(button=>{const active=button.dataset.width===input.value&&button.dataset.length===($('tiles-size-width').value)&&button.dataset.length=== $('tiles-size-length').value;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));});
    const custom=presets.find(button=>button.dataset.custom==='true');
    const isPreset=presets.some(button=>button.dataset.width===$('tiles-size-width').value&&button.dataset.length===$('tiles-size-length').value);
    if(!isPreset&&custom){custom.classList.add('is-active');custom.setAttribute('aria-pressed','true');}
  }));
  document.querySelectorAll('.tiles-waste-option').forEach(button=>button.addEventListener('click',()=>{
    $('tiles-waste').value=button.dataset.waste;
    document.querySelectorAll('.tiles-waste-option').forEach(item=>{const active=item===button;item.classList.toggle('is-active',active);item.setAttribute('aria-pressed',String(active));});
  }));
  $('tiles-waste').addEventListener('input',()=>{
    document.querySelectorAll('.tiles-waste-option').forEach(button=>{const active=Number(button.dataset.waste)===Number($('tiles-waste').value);button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));});
  });
  form.addEventListener('reset',()=>setTimeout(()=>{
    last=null;show('tiles-results',false);show('tiles-error',false);
    presets.forEach(button=>{const active=button.dataset.width==='30'&&button.dataset.length==='30';button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));});
    document.querySelectorAll('.tiles-waste-option').forEach(button=>{const active=button.dataset.waste==='10';button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));});
    $('tiles-cost-card').hidden=true;
  },0));
  form.addEventListener('submit',event=>{
    event.preventDefault();show('tiles-error',false);
    try{
      const result=window.TilesCalculatorEngine.calculateTiles({
        length:$('tiles-length').value,width:$('tiles-width').value,
        tileWidth:$('tiles-size-width').value,tileLength:$('tiles-size-length').value,
        waste:$('tiles-waste').value,tilesPerBox:$('tiles-per-box').value.trim()===''?null:$('tiles-per-box').value,
        pricePerSquareMetre:$('tiles-price').value.trim()===''?null:$('tiles-price').value
      });
      last=result;
      $('tiles-total').textContent=String(result.totalTiles);
      $('tiles-area').textContent=fmt(result.area);
      $('tiles-unit-area').textContent=fmt(result.tileArea,4);
      $('tiles-base').textContent=String(result.baseTiles);
      $('tiles-extra').textContent=String(result.extraTiles);
      $('tiles-boxes').textContent=result.boxes===null?'—':String(result.boxes);
      $('tiles-purchase-area').textContent=fmt(result.purchaseArea);
      $('tiles-box-summary').textContent=result.boxes===null
        ?'عدد الكراتين غير محسوب لأن عدد البلاطات في الكرتونة غير محدد.'
        :'تحتاج إلى '+result.boxes+' كرتونة كاملة، بإجمالي '+result.purchasedTiles+' بلاطة.';
      $('tiles-cost-card').hidden=result.cost===null;
      if(result.cost!==null)$('tiles-cost').textContent=money(result.cost);
      $('tiles-formula').textContent='('+fmt(result.area)+' م² ÷ '+fmt(result.tileArea,4)+' م²) × (1 + '+result.waste+'% هدر) = '+result.totalTiles+' بلاطة.';
      show('tiles-results',true);
      $('tiles-feedback').textContent='';
      $('tiles-results').scrollIntoView({behavior:'smooth',block:'nearest'});
    }catch(error){
      $('tiles-error').textContent=error.message;
      show('tiles-error',true);show('tiles-results',false);
    }
  });
  $('tiles-copy').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(summary());$('tiles-feedback').textContent='تم نسخ النتائج.';}
    catch(error){$('tiles-feedback').textContent='تعذر النسخ تلقائيًا؛ يمكنك استخدام الطباعة.';}
  });
  $('tiles-share').addEventListener('click',async()=>{
    const text=summary();
    if(navigator.share){try{await navigator.share({title:'نتيجة حاسبة البلاط - Tools DZ',text,url:location.href});}catch(error){if(error.name!=='AbortError')$('tiles-feedback').textContent='تعذرت المشاركة.';}}
    else if(navigator.clipboard){try{await navigator.clipboard.writeText(text+'\n'+location.href);$('tiles-feedback').textContent='تم نسخ النتيجة والرابط للمشاركة.';}catch(error){$('tiles-feedback').textContent='المشاركة غير متاحة في هذا المتصفح.';}}
    else $('tiles-feedback').textContent='المشاركة غير متاحة في هذا المتصفح.';
  });
  $('tiles-print').addEventListener('click',()=>window.print());
})();
