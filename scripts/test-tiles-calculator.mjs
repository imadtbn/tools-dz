import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const {calculateTiles}=require('../assets/js/tiles-calculator-engine.js');

const sample=calculateTiles({length:5,width:4,tileWidth:60,tileLength:60,waste:10,tilesPerBox:4,pricePerSquareMetre:2500});
assert.equal(sample.area,20);
assert.equal(sample.tileArea,0.36);
assert.equal(sample.baseTiles,56);
assert.equal(sample.totalTiles,62);
assert.equal(sample.extraTiles,6);
assert.equal(sample.boxes,16);
assert.equal(sample.purchasedTiles,64);
assert.equal(sample.purchaseArea,23.04);
assert.equal(sample.cost,57600);

const withoutBoxes=calculateTiles({length:3,width:2,tileWidth:30,tileLength:30,waste:0});
assert.equal(withoutBoxes.totalTiles,67);
assert.equal(withoutBoxes.boxes,null);
assert.equal(withoutBoxes.purchasedTiles,67);

assert.throws(()=>calculateTiles({length:0,width:2,tileWidth:60,tileLength:60,waste:10}),/النطاق/);
assert.throws(()=>calculateTiles({length:2,width:2,tileWidth:0,tileLength:60,waste:10}),/النطاق/);
assert.throws(()=>calculateTiles({length:2,width:2,tileWidth:60,tileLength:60,waste:51}),/النطاق/);
assert.throws(()=>calculateTiles({length:2,width:2,tileWidth:60,tileLength:60,waste:10,tilesPerBox:1.5}),/النطاق/);
console.log('Tiles calculator engine tests passed.');
