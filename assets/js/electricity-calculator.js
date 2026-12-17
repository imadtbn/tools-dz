(() => {
  'use strict';
  const list=document.getElementById('appliance-list');
  if(!list)return;
  const $=id=>document.getElementById(id);
  const fmt=(n,d=2)=>new Intl.NumberFormat('ar-DZ',{minimumFractionDigits:0,maximumFractionDigits:d}).format(n);
  const money=n=>new Intl.NumberFormat('ar-DZ',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
  let latest=null;
  const rowTemplate=(index)=>'<article class="appliance-row" data-appliance><div class="appliance-row-heading"><strong>الجهاز '+index+'</strong><button type="button" class="appliance-remove" aria-label="حذف الجهاز"><i class="fa-solid fa-trash" aria-hidden="true"></i></button></div><div class="appliance-fields"><div class="electricity-field appliance-name-field"><label>اسم الجهاز</label><input type="text" data-field="name" maxlength="60" value="جهاز كهربائي" placeholder="مثال: مكيف الهواء"></div><div class="electricity-field"><label>القدرة (واط)</label><input type="number" data-field="watts" min="1" max="100000" step="1" value="1000" inputmode="decimal" required></div><div class="electricity-field"><label>ساعات التشغيل يوميًا</label><input type="number" data-field="hours" min="0" max="24" step="0.1" value="4" inputmode="decimal" required></div><div class="electricity-field"><label>أيام التشغيل شهريًا</label><input type="number" data-field="days" min="0" max="31" step="1" value="30" inputmode="numeric" required></div><div class="electricity-field"><label>عدد الأجهزة</label><input type="number" data-field="quantity" min="1" max="100" step="1" value="1" inputmode="numeric" required></div></div><p class="appliance-row-consumption">استهلاك هذا الجهاز: <strong data-row-kwh>—</strong> kWh / شهر</p></article>';
  const rows=()=>[...list.querySelectorAll('[data-appliance]')];
  const syncRows=()=>{
    rows().forEach((row,i)=>{
      row.querySelector('.appliance-row-heading strong').textContent='الجهاز '+(i+1);
      row.querySelector('.appliance-remove').disabled=rows().length===1;
    });
  };
  const getInput=()=>rows().map(row=>{
    const val=key=>row.querySelector('[data-field="'+key+'"]').value;
    return {name:val('name'),watts:val('watts'),hours:val('hours'),days:val('days'),quantity:val('quantity')};
  });
  const makeSummary=()=>{
    if(!latest)return '';
    const lines=['حاسبة استهلاك الأجهزة الكهربائية - Tools DZ','تعريفة CREG المنزلية 54M - تقدير قبل الضرائب والرسوم',''];
    latest.rows.forEach(r=>lines.push(r.name+': '+fmt(r.monthlyKwh)+' kWh / شهر — '+money(r.monthlyCost)+' دج / شهر'));
    lines.push('إجمالي الاستهلاك اليومي: '+fmt(latest.totalDailyKwh)+' kWh');
    lines.push('إجمالي الاستهلاك الشهري: '+fmt(latest.totalMonthlyKwh)+' kWh');
    lines.push('التكلفة الشهرية الإضافية: '+money(latest.monthlyCost)+' دج');
    lines.push('الاستهلاك الأساسي الفصلي: '+fmt(latest.baseQuarterKwh)+' kWh');
    lines.push('التكلفة تقديرية قبل الضرائب والرسوم الثابتة.');
    return lines.join('\n');
  };
  const calculate=()=>{
    $('electricity-error').hidden=true;
    try{
      const result=window.ElectricityCalculatorEngine.calculateAppliances(getInput(),$('base-consumption').value||0);
      latest=result;
      rows().forEach((row,i)=>row.querySelector('[data-row-kwh]').textContent=fmt(result.rows[i].monthlyKwh));
      $('total-monthly-cost').textContent=money(result.monthlyCost);
      $('total-daily-kwh').textContent=fmt(result.totalDailyKwh);
      $('total-monthly-kwh').textContent=fmt(result.totalMonthlyKwh);
      $('total-quarterly-kwh').textContent=fmt(result.addedQuarterKwh);
      $('total-daily-cost').textContent=money(result.dailyCost);
      $('total-quarterly-cost').textContent=money(result.quarterlyCost);
      $('effective-rate').textContent=fmt(result.effectiveRate,4);
      const breakdown=$('appliance-breakdown-list');
      breakdown.replaceChildren();
      result.rows.forEach(r=>{
        const item=document.createElement('div');item.className='appliance-breakdown-row';
        const name=document.createElement('span');name.textContent=r.name;
        const usage=document.createElement('small');usage.textContent=fmt(r.monthlyKwh)+' kWh / شهر';
        const cost=document.createElement('strong');cost.textContent=money(r.monthlyCost)+' دج';
        item.append(name,usage,cost);breakdown.append(item);
      });
      $('tariff-band-note').textContent='الاستهلاك الأساسي الفصلي '+fmt(result.baseQuarterKwh)+' kWh، وبعد إضافة الأجهزة يصبح '+fmt(result.quarterlyTotalKwh)+' kWh. تكلفة الأجهزة هي الفرق بين تقدير التعريفة قبل الإضافة وبعدها، ثم قُسمت على ثلاثة أشهر.';
      $('electricity-feedback').textContent='';
      $('electricity-results').hidden=false;
      $('electricity-results').scrollIntoView({behavior:'smooth',block:'nearest'});
    }catch(error){$('electricity-error').textContent=error.message;$('electricity-error').hidden=false;$('electricity-results').hidden=true;}
  };
  $('add-appliance').addEventListener('click',()=>{
    if(rows().length>=50){$('electricity-error').textContent='يمكن إضافة 50 جهازًا كحد أقصى.';$('electricity-error').hidden=false;return;}
    list.insertAdjacentHTML('beforeend',rowTemplate(rows().length+1));syncRows();latest=null;$('electricity-results').hidden=true;
  });
  list.addEventListener('click',event=>{
    const button=event.target.closest('.appliance-remove');if(!button)return;
    if(rows().length===1)return;
    button.closest('[data-appliance]').remove();syncRows();latest=null;$('electricity-results').hidden=true;
  });
  list.addEventListener('input',event=>{
    if(!event.target.matches('[data-field]'))return;
    latest=null;$('electricity-results').hidden=true;
  });
  $('base-consumption').addEventListener('input',()=>{$('electricity-results').hidden=true;latest=null;});
  $('calculate-appliances').addEventListener('click',calculate);
  $('reset-appliances').addEventListener('click',()=>{
    list.innerHTML=rowTemplate(1).replace('disabled><i class="fa-solid fa-trash"','disabled><i class="fa-solid fa-trash"');
    list.querySelector('[data-field="name"]').value='جهاز كهربائي';
    list.querySelector('[data-field="watts"]').value='1000';
    list.querySelector('[data-field="hours"]').value='4';
    list.querySelector('[data-field="days"]').value='30';
    list.querySelector('[data-field="quantity"]').value='1';
    $('base-consumption').value='0';$('electricity-error').hidden=true;$('electricity-results').hidden=true;latest=null;syncRows();
  });
  $('copy-electricity').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(makeSummary());$('electricity-feedback').textContent='تم نسخ النتائج.';}
    catch(error){$('electricity-feedback').textContent='تعذر النسخ في هذا المتصفح.';}
  });
  $('print-electricity').addEventListener('click',()=>window.print());
  syncRows();
})();
