import test from 'node:test';
import assert from 'node:assert/strict';
import { cartItemKey, describeFlavors, validPhone, validWhatsAppNumber } from '../src/lib/order-utils.ts';
import type { ChocolateProduct } from '../src/types/index.ts';

const milk = {id:'milk',name:'Milk',category:'classic',isActive:true,isExperimental:false} as ChocolateProduct;
const coffee = {id:'coffee',name:'Coffee',category:'coffee',isActive:true,isExperimental:false} as ChocolateProduct;
const lab = {id:'lab',name:'Lab',category:'experimental',isActive:true,isExperimental:true} as ChocolateProduct;
test('wrapper variants have independent keys', () => {
  assert.notEqual(cartItemKey({product:milk,selectedWrapper:'Gold'}),cartItemKey({product:milk,selectedWrapper:'Silver'}));
});
test('exact flavor composition survives order summary', () => {
  assert.equal(describeFlavors({milk:4,coffee:2},[milk,coffee],6),'Milk × 4, Coffee × 2');
});
test('invalid, incomplete or experimental assortments fail validation', () => {
  for (const counts of [{milk:5},{milk:7},{milk:6,coffee:-1},{milk:5.5,coffee:0.5},{lab:6},{unknown:6}])
    assert.equal(describeFlavors(counts,[milk,coffee,lab],6),null);
});
test('phone validation accepts plausible international numbers and rejects malformed input', () => {
  assert.equal(validPhone('+91 99999 99999'),true);
  assert.equal(validPhone('abc1234567890'),false);
  assert.equal(validPhone('1234'),false);
  assert.equal(validWhatsAppNumber('919999999999'),true);
  assert.equal(validWhatsAppNumber('0000000000'),false);
});
