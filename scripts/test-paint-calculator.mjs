import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const {calculatePaint}=require('../assets/js/paint-calculator-engine.js');

const room=calculatePaint({
  wallLength:18,height:2.8,doors:1,doorArea:1.89,windows:2,windowArea:1.5,
  ceilingArea:0,coats:2,coverage:10,waste:10,canSize:4
});
assert.equal(room.wallArea,50.4);
assert.equal(room.openingsArea,4.89);
assert.equal(room.netArea,45.51);
assert.ok(Math.abs(room.litres-10.0122)<1e-9);
assert.equal(room.cans,3);
assert.equal(room.purchaseLitres,12);

const manualCeiling=calculatePaint({
  wallLength:12,height:2.8,doors:0,doorArea:1.89,windows:0,windowArea:1.5,
  ceilingArea:20,coats:2,coverage:10,waste:0,canSize:10,pricePerCan:3500,
  primer:{coverage:9,coats:1}
});
assert.ok(Math.abs(manualCeiling.netArea-53.6)<1e-9);
assert.equal(manualCeiling.cost,7000);
assert.ok(Math.abs(manualCeiling.primerLitres-(53.6/9))<1e-9);

assert.throws(()=>calculatePaint({
  wallLength:2,height:2,doors:3,doorArea:2,windows:0,windowArea:0,
  coats:2,coverage:10,waste:0,canSize:4
}),/الفتحات/);
assert.throws(()=>calculatePaint({
  wallLength:10,height:2,doors:0,doorArea:0,windows:0,windowArea:0,
  coats:2,coverage:0,waste:0,canSize:4
}),/النطاق/);
console.log('Paint calculator engine tests passed.');
