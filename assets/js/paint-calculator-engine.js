(function(root,factory){
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.PaintCalculatorEngine=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const number=(value,label,min,max,integer=false)=>{
    const n=Number(value);
    if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw new RangeError(label+' خارج النطاق المسموح.');
    return n;
  };
  function calculatePaint(input){
    const wallLength=number(input.wallLength,'مجموع أطوال الجدران',.1,10000);
    const height=number(input.height,'ارتفاع الجدار',.5,20);
    const doors=number(input.doors??0,'عدد الأبواب',0,100,true);
    const doorArea=number(input.doorArea??0,'مساحة الباب',0,20);
    const windows=number(input.windows??0,'عدد النوافذ',0,100,true);
    const windowArea=number(input.windowArea??0,'مساحة النافذة',0,20);
    const ceilingArea=number(input.ceilingArea??0,'مساحة السقف',0,100000);
    const coats=number(input.coats,'عدد الطبقات',1,4,true);
    const coverage=number(input.coverage,'معدل التغطية',.1,100);
    const waste=number(input.waste??0,'نسبة الاحتياط',0,50);
    const canSize=number(input.canSize,'سعة العبوة',.1,1000);
    const wallArea=wallLength*height;
    const openingsArea=doors*doorArea+windows*windowArea;
    if(openingsArea>wallArea)throw new RangeError('مساحة الفتحات أكبر من مساحة الجدران.');
    const netArea=wallArea-openingsArea+ceilingArea;
    if(netArea<=0)throw new RangeError('صافي مساحة الطلاء يجب أن يكون أكبر من صفر.');
    const baseLitres=netArea*coats/coverage;
    const litres=baseLitres*(1+waste/100);
    const cans=Math.ceil((litres-Number.EPSILON*10)/canSize);
    const purchaseLitres=cans*canSize;
    const pricePerCan=input.pricePerCan===null||input.pricePerCan===undefined||input.pricePerCan===''?null:number(input.pricePerCan,'سعر العبوة',0,100000000);
    const primer=input.primer||null;
    let primerLitres=0;
    if(primer){
      const primerCoverage=number(primer.coverage,'تغطية طبقة الأساس',.1,100);
      const primerCoats=number(primer.coats,'عدد طبقات الأساس',1,2,true);
      primerLitres=netArea*primerCoats/primerCoverage*(1+waste/100);
    }
    return {wallArea,openingsArea,ceilingArea,netArea,baseLitres,litres,cans,canSize,purchaseLitres,pricePerCan,cost:pricePerCan===null?null:cans*pricePerCan,primerLitres};
  }
  return {calculatePaint};
});
