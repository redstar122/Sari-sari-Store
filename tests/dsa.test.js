/**
 * Unit tests for the three custom data structures + cart undo logic.
 * Run with:  npm test
 * Uses Node's built-in test runner (node:test) — no extra libraries.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import HashTable from '../src/dsa/HashTable.js';
import MinHeap from '../src/dsa/MinHeap.js';
import Stack from '../src/dsa/Stack.js';
import { reverseCartAction, CART_ACTION } from '../src/utils/cartActions.js';
import { parseWholeQuantity, parseMoney, validateProductForm } from '../src/utils/validation.js';
import { createSampleProducts } from '../src/utils/sampleData.js';

/* ================================================================ */
/*  HASH TABLE                                                      */
/* ================================================================ */
describe('HashTable', () => {
  test('insert() then get() returns the stored product', () => {
    const table = new HashTable();
    table.insert('4800194152303', { name: 'Kopiko' });
    assert.deepEqual(table.get('4800194152303'), { name: 'Kopiko' });
    assert.equal(table.size(), 1);
  });

  test('get() on an unknown barcode returns null (no crash)', () => {
    const table = new HashTable();
    assert.equal(table.get('0000000000000'), null);
    assert.equal(table.get(''), null);
  });

  test('insert() rejects a duplicate key', () => {
    const table = new HashTable();
    assert.equal(table.insert('111', 'first'), true);
    assert.equal(table.insert('111', 'second'), false);
    assert.equal(table.get('111'), 'first');
    assert.equal(table.size(), 1);
  });

  test('update() changes an existing value and fails for a missing key', () => {
    const table = new HashTable();
    table.insert('111', { stock: 5 });
    assert.equal(table.update('111', { stock: 3 }), true);
    assert.deepEqual(table.get('111'), { stock: 3 });
    assert.equal(table.update('999', { stock: 1 }), false);
  });

  test('remove() deletes a key and returns false if it does not exist', () => {
    const table = new HashTable();
    table.insert('111', 'a');
    table.insert('222', 'b');
    assert.equal(table.remove('111'), true);
    assert.equal(table.get('111'), null);
    assert.equal(table.get('222'), 'b');
    assert.equal(table.size(), 1);
    assert.equal(table.remove('111'), false);
  });

  test('hash() is deterministic and always inside 0..capacity-1', () => {
    const table = new HashTable(16);
    for (const code of ['4800016644283', '1', '999999', 'abc']) {
      const h = table.hash(code);
      assert.equal(h, table.hash(code));
      assert.ok(h >= 0 && h < table.capacity);
    }
  });

  test('collisions are handled by chaining (keys in the same bucket)', () => {
    // capacity 4 and no resize below 3 items: find keys that collide
    const table = new HashTable(4);
    const sameBucket = [];
    for (let i = 0; sameBucket.length < 2; i++) {
      const key = String(1000 + i);
      if (table.hash(key) === table.hash('1000')) sameBucket.push(key);
    }
    table.insert(sameBucket[0], 'first');
    table.insert(sameBucket[1], 'second');
    const bucket = table.getBucketSnapshot()[table.hash(sameBucket[0])];
    assert.equal(bucket.length, 2, 'both keys live in one bucket chain');
    assert.equal(table.get(sameBucket[0]), 'first');
    assert.equal(table.get(sameBucket[1]), 'second');

    // removing the head of a chain keeps the rest reachable
    table.remove(sameBucket[1]); // head (inserted last)
    assert.equal(table.get(sameBucket[0]), 'first');
  });

  test('resizes (doubles) when load factor exceeds 0.75 and keeps every key', () => {
    const table = new HashTable(8);
    for (let i = 0; i < 6; i++) table.insert(`key${i}`, i); // 6/8 = 0.75 → no resize yet
    assert.equal(table.capacity, 8);
    table.insert('key6', 6); // 7/8 = 0.875 → resize
    assert.equal(table.capacity, 16);
    assert.equal(table.resizeCount, 1);
    for (let i = 0; i < 7; i++) assert.equal(table.get(`key${i}`), i);
    assert.ok(table.loadFactor() <= 0.75);
  });

  test('handles all 23 sample products', () => {
    const table = new HashTable(8);
    const products = createSampleProducts();
    for (const p of products) assert.equal(table.insert(p.barcode, p), true);
    assert.equal(table.size(), products.length);
    assert.equal(table.capacity, 32); // 8 → 16 → 32
    for (const p of products) assert.equal(table.get(p.barcode).name, p.name);
    assert.equal(table.values().length, products.length);
  });

  test('traceLookup() reports the bucket and compared keys', () => {
    const table = new HashTable();
    table.insert('4800194152303', { name: 'Kopiko' });
    const trace = table.traceLookup('4800194152303');
    assert.equal(trace.found, true);
    assert.equal(trace.bucketIndex, table.hash('4800194152303'));
    assert.equal(table.traceLookup('123').found, false);
  });
});

/* ================================================================ */
/*  MIN HEAP                                                        */
/* ================================================================ */

/** Checks the heap property AND that the position map is correct. */
function assertValidHeap(heap) {
  const items = heap.heap;
  for (let i = 0; i < items.length; i++) {
    const left = 2 * i + 1;
    const right = 2 * i + 2;
    if (left < items.length) assert.ok(items[i].priority <= items[left].priority, `heap broken at ${i}/${left}`);
    if (right < items.length) assert.ok(items[i].priority <= items[right].priority, `heap broken at ${i}/${right}`);
    assert.equal(heap.positionMap.get(items[i].key), i, `position map wrong for ${items[i].key}`);
  }
  assert.equal(heap.positionMap.size(), items.length);
}

describe('MinHeap', () => {
  function buildSampleHeap() {
    const heap = new MinHeap();
    heap.insert('coke', 24);
    heap.insert('kopiko', 2);
    heap.insert('rice', 25);
    heap.insert('piattos', 9);
    heap.insert('sardines', 30);
    heap.insert('milk', 4);
    return heap;
  }

  test('peek() returns the lowest stock without removing it', () => {
    const heap = buildSampleHeap();
    assert.deepEqual(heap.peek(), { key: 'kopiko', priority: 2 });
    assert.equal(heap.size(), 6);
    assertValidHeap(heap);
  });

  test('peek() and extractMin() on an empty heap return null', () => {
    const heap = new MinHeap();
    assert.equal(heap.peek(), null);
    assert.equal(heap.extractMin(), null);
  });

  test('extractMin() returns items in ascending stock order', () => {
    const heap = buildSampleHeap();
    const order = [];
    while (!heap.isEmpty()) {
      order.push(heap.extractMin().priority);
      assertValidHeap(heap);
    }
    assert.deepEqual(order, [2, 4, 9, 24, 25, 30]);
  });

  test('insert() rejects a duplicate key', () => {
    const heap = buildSampleHeap();
    assert.equal(heap.insert('kopiko', 100), false);
    assert.equal(heap.size(), 6);
  });

  test('updateKey() — a sale that lowers stock moves the item UP to the root', () => {
    const heap = buildSampleHeap();
    heap.updateKey('sardines', 0); // sold out
    assert.deepEqual(heap.peek(), { key: 'sardines', priority: 0 });
    assertValidHeap(heap);
  });

  test('updateKey() — a restock that raises stock moves the item DOWN', () => {
    const heap = buildSampleHeap();
    heap.updateKey('kopiko', 50);
    assert.deepEqual(heap.peek(), { key: 'milk', priority: 4 });
    assertValidHeap(heap);
  });

  test('updateKey() on an unknown key returns false', () => {
    const heap = buildSampleHeap();
    assert.equal(heap.updateKey('nothing', 1), false);
  });

  test('remove() deletes any item and keeps the heap valid', () => {
    const heap = buildSampleHeap();
    assert.equal(heap.remove('piattos'), true);
    assert.equal(heap.contains('piattos'), false);
    assertValidHeap(heap);
    assert.equal(heap.remove('kopiko'), true); // remove the root
    assert.deepEqual(heap.peek(), { key: 'milk', priority: 4 });
    assertValidHeap(heap);
    assert.equal(heap.remove('nothing'), false);
  });

  test('ties are broken by key so the order is predictable', () => {
    const heap = new MinHeap();
    heap.insert('b', 5);
    heap.insert('a', 5);
    assert.equal(heap.peek().key, 'a');
  });

  test('getSortedItems() lists ascending order WITHOUT changing the heap', () => {
    const heap = buildSampleHeap();
    const before = heap.toArray();
    const sorted = heap.getSortedItems().map((x) => x.priority);
    assert.deepEqual(sorted, [2, 4, 9, 24, 25, 30]);
    assert.deepEqual(heap.toArray(), before);
  });

  test('stress: 200 random updates keep the heap valid', () => {
    const heap = new MinHeap();
    for (let i = 0; i < 50; i++) heap.insert(`p${i}`, (i * 37) % 101);
    for (let i = 0; i < 200; i++) {
      heap.updateKey(`p${(i * 7) % 50}`, (i * 53) % 97);
      assertValidHeap(heap);
    }
  });
});

/* ================================================================ */
/*  STACK                                                           */
/* ================================================================ */
describe('Stack', () => {
  test('push() / pop() follow Last-In, First-Out', () => {
    const stack = new Stack();
    stack.push('Add Coca-Cola x2');
    stack.push('Add Lucky Me x3');
    stack.push('Add Kopiko x1');
    assert.equal(stack.size(), 3);
    assert.equal(stack.pop(), 'Add Kopiko x1');
    assert.equal(stack.pop(), 'Add Lucky Me x3');
    assert.equal(stack.pop(), 'Add Coca-Cola x2');
  });

  test('pop() and peek() on an empty stack return null (no crash)', () => {
    const stack = new Stack();
    assert.equal(stack.isEmpty(), true);
    assert.equal(stack.pop(), null);
    assert.equal(stack.peek(), null);
    assert.equal(stack.size(), 0);
  });

  test('peek() shows the top without removing it', () => {
    const stack = new Stack();
    stack.push(1);
    stack.push(2);
    assert.equal(stack.peek(), 2);
    assert.equal(stack.size(), 2);
  });

  test('clear() empties the stack (used after checkout)', () => {
    const stack = new Stack();
    stack.push(1);
    stack.push(2);
    stack.clear();
    assert.equal(stack.isEmpty(), true);
    assert.equal(stack.pop(), null);
  });

  test('toArray() lists top → bottom', () => {
    const stack = new Stack();
    stack.push('a');
    stack.push('b');
    stack.push('c');
    assert.deepEqual(stack.toArray(), ['c', 'b', 'a']);
  });
});

/* ================================================================ */
/*  CART UNDO (Stack + reverseCartAction)                           */
/* ================================================================ */
describe('Cart undo with the Stack', () => {
  const coke = { barcode: 'C', name: 'Coca-Cola', price: 20 };
  const lucky = { barcode: 'L', name: 'Lucky Me', price: 16 };
  const kopiko = { barcode: 'K', name: 'Kopiko', price: 9 };

  function add(cart, stack, product, qty) {
    const existing = cart.find((i) => i.barcode === product.barcode);
    const prevQty = existing ? existing.qty : 0;
    const newQty = prevQty + qty;
    stack.push({ type: CART_ACTION.ADD, barcode: product.barcode, name: product.name, prevQty, newQty });
    return existing
      ? cart.map((i) => (i.barcode === product.barcode ? { ...i, qty: newQty } : i))
      : [...cart, { ...product, qty: newQty }];
  }

  test('project example: Coke x2, Lucky Me x3, Kopiko x1 → Undo removes Kopiko', () => {
    const stack = new Stack();
    let cart = [];
    cart = add(cart, stack, coke, 2);
    cart = add(cart, stack, lucky, 3);
    cart = add(cart, stack, kopiko, 1);

    cart = reverseCartAction(cart, stack.pop());
    assert.deepEqual(cart.map((i) => `${i.name} x${i.qty}`), ['Coca-Cola x2', 'Lucky Me x3']);

    cart = reverseCartAction(cart, stack.pop());
    assert.deepEqual(cart.map((i) => `${i.name} x${i.qty}`), ['Coca-Cola x2']);
  });

  test('undo of adding more of an existing item restores the old quantity', () => {
    const stack = new Stack();
    let cart = add([], stack, coke, 2);
    cart = add(cart, stack, coke, 3); // now x5
    cart = reverseCartAction(cart, stack.pop());
    assert.equal(cart[0].qty, 2);
  });

  test('undo of REMOVE puts the item back at the same position', () => {
    const cart = [
      { ...coke, qty: 2 },
      { ...lucky, qty: 3 },
      { ...kopiko, qty: 1 },
    ];
    const action = { type: CART_ACTION.REMOVE, item: cart[1], index: 1 };
    const afterRemove = cart.filter((i) => i.barcode !== 'L');
    assert.deepEqual(reverseCartAction(afterRemove, action), cart);
  });

  test('undo of CLEAR restores the whole cart', () => {
    const cart = [{ ...coke, qty: 2 }];
    const action = { type: CART_ACTION.CLEAR, items: cart };
    assert.deepEqual(reverseCartAction([], action), cart);
  });
});

/* ================================================================ */
/*  CHECKOUT FLOW (HashTable + MinHeap working together)            */
/* ================================================================ */
describe('Checkout flow integration', () => {
  test('selling stock updates the HashTable and moves the item in the MinHeap', () => {
    const table = new HashTable(8);
    const heap = new MinHeap();
    for (const p of createSampleProducts()) {
      table.insert(p.barcode, p);
      heap.insert(p.barcode, p.stock);
    }
    // Lowest at start: Safeguard soap (0)
    assert.equal(table.get(heap.peek().key).name, 'Safeguard Pure White Soap 60g');

    // Restock the soap → it should leave the top
    const soap = table.get('4800888147012');
    table.update(soap.barcode, { ...soap, stock: 24 });
    heap.updateKey(soap.barcode, 24);
    assert.equal(table.get(heap.peek().key).name, 'Kopiko Brown Coffee 3-in-1 25g'); // 2 left

    // Sell 30 SkyFlakes (60 → 30) and all Coke (24 → 0)
    const sky = table.get('4800092113014');
    table.update(sky.barcode, { ...sky, stock: 30 });
    heap.updateKey(sky.barcode, 30);
    const coke = table.get('4801981116072');
    table.update(coke.barcode, { ...coke, stock: 0 });
    heap.updateKey(coke.barcode, 0);

    assert.equal(table.get('4800092113014').stock, 30);
    assert.deepEqual(heap.peek(), { key: '4801981116072', priority: 0 });
    assertValidHeap(heap);
  });
});

/* ================================================================ */
/*  INPUT VALIDATION (edge cases from the project guide)            */
/* ================================================================ */
describe('Input validation', () => {
  test('quantity: rejects empty, letters, negative, zero and decimals', () => {
    assert.equal(parseWholeQuantity('').ok, false);
    assert.equal(parseWholeQuantity('abc').ok, false);
    assert.equal(parseWholeQuantity('-3').ok, false);
    assert.equal(parseWholeQuantity('0').ok, false);
    assert.equal(parseWholeQuantity('2.5').ok, false);
    assert.deepEqual(parseWholeQuantity(' 4 '), { ok: true, value: 4 });
  });

  test('money: rejects negative and non-numeric, accepts 2 decimals', () => {
    assert.equal(parseMoney('-10').ok, false);
    assert.equal(parseMoney('abc').ok, false);
    assert.equal(parseMoney('10.555').ok, false);
    assert.deepEqual(parseMoney('99.50'), { ok: true, value: 99.5 });
  });

  test('product form: blank name and negative price are rejected', () => {
    const result = validateProductForm({ name: '  ', barcode: '12345', category: 'Food', price: '-5', stock: '3', reorderLevel: '1' });
    assert.equal(result.ok, false);
    assert.ok(result.errors.name);
    assert.ok(result.errors.price);
  });

  test('product form: a valid product passes', () => {
    const result = validateProductForm({ name: 'Bread', barcode: '4801234567890', category: 'Food', price: '12.50', stock: '10', reorderLevel: '3' });
    assert.equal(result.ok, true);
    assert.equal(result.product.price, 12.5);
  });
});
