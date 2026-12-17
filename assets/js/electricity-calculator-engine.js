(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.ElectricityCalculatorEngine=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const BANDS=[{limit:125,rate:1.7787},{limit:250,rate:4.1789},{limit:1000,rate:4.8120},{limit:Infinity,rate:5.4796}];
  const finite=(v,label,min,max)=>{const n=Number(v);if(!Number.isFinite(n)||n<min||n>max)throw new RangeError(label+' خارج النطاق المسموح.');return n;};
  function progressiveBill(kwh){
    const amount=finite(kwh,'الاستهلاك الفصلي',0,1000000000);
    let remaining=amount,previous=0,total=0;
    for(const band of BANDS){const slice=Math.max(0,Math.min(remaining,band.limit-previous));total+=slice*band.rate;remaining-=slice;previous=band.limit;if(remaining<=0)break;}
    return total;
  }
  function calculateAppliances(appliances,baseQuarterKwh=0){
    if(!Array.isArray(appliances)||appliances.length<1||appliances.length>50)throw new RangeError('أضف جهازًا واحدًا على الأقل، وبحد أقصى 50 جهازًا.');
    const base=finite(baseQuarterKwh,'الاستهلاك الأساسي',0,1000000);
    const rows=appliances.map((item,index)=>{
      const name=String(item.name||('جهاز '+(index+1))).trim().slice(0,60)||('جهاز '+(index+1));
      const watts=finite(item.watts,'القدرة الكهربائية',1,100000);
      const hours=finite(item.hours,'ساعات التشغيل اليومية',0,24);
      const days=finite(item.days,'أيام التشغيل الشهرية',0,31);
      const quantity=finite(item.quantity,'عدد الأجهزة',1,100);
      if(!Number.isInteger(quantity))throw new RangeError('عدد الأجهزة يجب أن يكون عددًا صحيحًا.');
      const dailyKwh=watts/1000*hours*quantity;
      const monthlyKwh=dailyKwh*days;
      return {name,watts,hours,days,quantity,dailyKwh,monthlyKwh};
    });
    const totalDailyKwh=rows.reduce((s,r)=>s+r.dailyKwh,0);
    const totalMonthlyKwh=rows.reduce((s,r)=>s+r.monthlyKwh,0);
    const addedQuarterKwh=totalMonthlyKwh*3;
    const baseBill=progressiveBill(base);
    const afterBill=progressiveBill(base+addedQuarterKwh);
    const quarterlyCost=afterBill-baseBill;
    const monthlyCost=quarterlyCost/3;
    const dailyCost=monthlyCost/30;
    const effectiveRate=totalMonthlyKwh>0?monthlyCost/totalMonthlyKwh:0;
    const rowsWithCost=rows.map(r=>({...r,monthlyCost:totalMonthlyKwh>0?monthlyCost*r.monthlyKwh/totalMonthlyKwh:0}));
    return {rows:rowsWithCost,totalDailyKwh,totalMonthlyKwh,addedQuarterKwh,baseQuarterKwh:base,baseBill,afterBill,quarterlyCost,monthlyCost,dailyCost,effectiveRate,quarterlyTotalKwh:base+addedQuarterKwh};
  }
  return {BANDS,progressiveBill,calculateAppliances};
});
