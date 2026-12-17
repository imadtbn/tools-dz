import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const {progressiveBill,calculateAppliances}=require('../assets/js/electricity-calculator-engine.js');
const approx=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9,actual+' is not close to '+expected);

assert.equal(progressiveBill(100),177.87);
approx(progressiveBill(125),222.3375);
approx(progressiveBill(250),744.7);
approx(progressiveBill(1000),4353.7);
approx(progressiveBill(1125),5038.65);

const sample=calculateAppliances([{name:'سخان',watts:1000,hours:4,days:30,quantity:1}],0);
assert.equal(sample.totalDailyKwh,4);
assert.equal(sample.totalMonthlyKwh,120);
assert.equal(sample.addedQuarterKwh,360);
assert.equal(sample.quarterlyCost,progressiveBill(360));
assert.equal(sample.monthlyCost,progressiveBill(360)/3);

const baseline=calculateAppliances([{name:'مكيف',watts:1000,hours:4,days:30,quantity:1}],500);
assert.equal(baseline.quarterlyCost,progressiveBill(860)-progressiveBill(500));
assert.equal(baseline.monthlyCost,baseline.quarterlyCost/3);

const multiple=calculateAppliances([
 {name:'ثلاجة',watts:150,hours:8,days:30,quantity:1},
 {name:'مصباح',watts:10,hours:5,days:30,quantity:4}
],100);
assert.equal(multiple.rows.length,2);
assert.ok(Math.abs(multiple.rows.reduce((s,r)=>s+r.monthlyCost,0)-multiple.monthlyCost)<1e-9);
assert.throws(()=>calculateAppliances([{watts:0,hours:1,days:1,quantity:1}]),/النطاق/);
assert.throws(()=>calculateAppliances([{watts:100,hours:25,days:1,quantity:1}]),/النطاق/);
assert.throws(()=>calculateAppliances([{watts:100,hours:1,days:1,quantity:1.5}]),/عددًا صحيحًا/);
assert.throws(()=>calculateAppliances([],0),/جهازًا واحدًا/);
console.log('Electricity appliance calculator tests passed.');
