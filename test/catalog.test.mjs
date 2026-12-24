import test from 'node:test';
import assert from 'node:assert/strict';
import { search, detail } from '../catalog.mjs';

test('default result window is two of four, with only public labels', () => {
  assert.deepEqual(search({query:'log'}), {
    total:4, truncated:true, items:[
      {id:'SW-101',name:'Aster Log'}, {id:'SW-102',name:'Birch Log'}
    ]
  });
});

test('filter precedes limit and preserves catalog order', () => {
  const result = search({query:'LOG',platform:'windows',limit:2});
  assert.deepEqual(result.items.map(x=>x.id), ['SW-101','SW-104']);
  assert.equal(result.truncated, false);
});

test('exact limit does not truncate', () => {
  assert.equal(search({query:'log',platform:'linux',limit:3}).truncated, false);
  assert.equal(search({query:'log',platform:'linux',limit:2}).truncated, true);
});

test('no search matches is distinct from an unknown record', () => {
  assert.deepEqual(search({query:'Solar'}), {items:[],total:0,truncated:false});
  assert.equal(detail({id:'SW-999'}), null);
});

test('detail defaults to English and supports German', () => {
  assert.equal(detail({id:'SW-101'}).summary, 'Explore service logs');
  assert.equal(detail({id:'SW-101',lang:'de'}).summary, 'Dienstprotokolle durchsuchen');
});

test('changing a result does not mutate catalog state', () => {
  const r = detail({id:'SW-101'});
  r.name = 'Edited';
  r.platforms.push('macos');
  const next = detail({id:'SW-101'});
  assert.equal(next.name, 'Aster Log');
  assert.deepEqual(next.platforms, ['linux','windows']);
});

test('invalid limits are never coerced or clamped', () => {
  for (const limit of [0,4,1.5,true,'2',null]) assert.throws(()=>search({query:'log',limit}));
});

test('query boundaries, character set and strict fields', () => {
  for (const query of ['', 'a', ' ', '*', ' log', 'a'.repeat(33), 1, null]) {
    assert.throws(()=>search({query}));
  }
  assert.doesNotThrow(()=>search({query:'a'.repeat(32)}));
  for (const extra of [{platform:'any'}, {lang:'fr'}, {file:'catalog.json'}]) {
    assert.throws(()=>search({query:'log',...extra}));
  }
});

test('detail only accepts an exact ID and optional language', () => {
  for (const id of ['SW-10','sw-101','SW-1010',123,null]) assert.throws(()=>detail({id}));
  assert.throws(()=>detail({id:'SW-101',includeInternal:true}));
});
