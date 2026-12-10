(function(root,factory){
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TilesCalculatorEngine=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const number=(value,label,min,max,integer=false)=>{
    const n=Number(value);
    if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw new RangeError(label+' خارج النطاق المسموح.');
    return n;
  };
  function calculateTiles(input){
    const length=number(input.length,'طول الأرضية',.1,1000);
    const width=number(input.width,'عرض الأرضية',.1,1000);
    const tileWidth=number(input.tileWidth,'عرض البلاطة',1,500);
    const tileLength=number(input.tileLength,'طول البلاطة',1,500);
    const waste=number(input.waste??0,'نسبة الهدر',0,50);
    const area=length*width;
    const tileArea=tileWidth*tileLength/10000;
    const rawTiles=area/tileArea;
    const baseTiles=Math.ceil(rawTiles-Number.EPSILON*10);
    const totalTiles=Math.ceil(rawTiles*(1+waste/100)-Number.EPSILON*10);
    const extraTiles=Math.max(0,totalTiles-baseTiles);
    const perBox=input.tilesPerBox===null||input.tilesPerBox===undefined||input.tilesPerBox===''?null:number(input.tilesPerBox,'عدد البلاطات في الكرتونة',1,1000,true);
    const boxes=perBox===null?null:Math.ceil(totalTiles/perBox);
    const purchasedTiles=boxes===null?totalTiles:boxes*perBox;
    const purchaseArea=purchasedTiles*tileArea;
    const pricePerSquareMetre=input.pricePerSquareMetre===null||input.pricePerSquareMetre===undefined||input.pricePerSquareMetre===''?null:number(input.pricePerSquareMetre,'سعر المتر المربع',0,100000000);
    const cost=pricePerSquareMetre===null?null:purchaseArea*pricePerSquareMetre;
    return {area,tileArea,rawTiles,baseTiles,totalTiles,extraTiles,waste,tilesPerBox:perBox,boxes,purchasedTiles,purchaseArea,pricePerSquareMetre,cost};
  }
  return {calculateTiles};
});
