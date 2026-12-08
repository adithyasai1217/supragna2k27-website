import assert from 'node:assert/strict';
import test from 'node:test';
import { FrameBudget } from '../src/dragon/frameBudget.ts';
test('phone rendering retains 60 Hz cadence on high refresh screens',()=>{
 for(const hz of [60,90,120,144]) {
  const budget=new FrameBudget();let draws=0;
  for(let i=0;i<hz*3;i++) if(budget.take(i*1000/hz,true)) draws++;
  assert.ok(Math.abs(draws-180)<=1, `${hz} Hz produced ${draws} draws`);
 }
});
test('sustained slow phone frames lower backing resolution while desktop is unrestricted',()=>{
 const budget=new FrameBudget();
 for(let i=0;i<200;i++) budget.take(i*40,true);
 assert.equal(budget.ratio,1);
 for(let i=0;i<200;i++) assert.equal(budget.take(i,false),true);
 budget.reset();assert.equal(budget.take(0,true),true);
});
test('brief hitches do not change resolution',()=>{
 const budget=new FrameBudget();
 for(let i=0;i<200;i++) budget.take(i*1000/60+(i===20?5:0),true);
 assert.equal(budget.ratio,1.25);
});
