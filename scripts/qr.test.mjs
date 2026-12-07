import test from 'node:test';
import assert from 'node:assert/strict';
import { art } from '../src/art.js';
import { defaults, encode, geometry, opacityAt, outputSize } from '../src/qr.js';

test('validates the complete destination without changing its payload', () => {
  const payload = 'https://example.org/print?id=12&edition=blue#details';
  assert.equal(encode(payload).text, payload);
  for (const input of ['example.org', 'mailto:help@example.org', 'https://user:pass@example.org', 'https://example.org/' + 'x'.repeat(5000)]) {
    assert.throws(() => encode(input));
  }
});

test('every gallery print carries a unique, valid QR destination', () => {
  assert.equal(art.length, 24);
  assert.equal(new Set(art.map(item => item.url)).size, art.length);
  for (const item of art) assert.ok(encode(item.url).modules.size > 0);
});

test('both formats keep the quiet zone at all five scales', () => {
  const qr = encode('https://example.org');
  for (const format of ['stamp','card']) {
    for (const scale of [1,2,4,6,8]) {
      const pixels = outputSize(qr, { format, scale });
      const grid = geometry(qr, format, pixels);
      assert.equal(grid.size, pixels);
      assert.ok(grid.margin >= 4);
    }
  }
});

test('the subject mask responds to shape, placement and off state', () => {
  assert.equal(opacityAt(.5,.5, defaults), defaults.inside / 100);
  assert.equal(opacityAt(.5,.5, {...defaults, shape:'off'}), defaults.outside / 100);
  assert.equal(opacityAt(.5,.5, {...defaults, fx:50}), defaults.outside / 100);
  assert.equal(opacityAt(.74,.77, {...defaults, shape:'ellipse'}), defaults.outside / 100);
  assert.ok(opacityAt(.74,.77, {...defaults, shape:'rectangle'}) < defaults.outside / 100);
});
