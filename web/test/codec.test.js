const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { SETTINGS, SCALES, encodeSetting, decode } = require('../midi-codec.js');

test('every CC 102–114 in the spec is encodable', () => {
  const spec = fs.readFileSync(path.join(__dirname, '../../docs/midi-spec.md'), 'utf8');
  const ccs = [...spec.matchAll(/^\| (1\d\d) \|/gm)].map(m => Number(m[1]));
  assert.ok(ccs.length >= 13);
  for (const cc of ccs) {
    const s = SETTINGS.find(x => x.cc === cc);
    assert.ok(s, 'CC ' + cc + ' missing from codec');
    assert.deepStrictEqual(encodeSetting(cc, s.min), [0xB0, cc, s.min]);
    assert.deepStrictEqual(encodeSetting(cc, s.max), [0xB0, cc, s.max]);
  }
});
test('CC numbers are unique', () => {
  assert.strictEqual(new Set(SETTINGS.map(s => s.cc)).size, SETTINGS.length);
});
test('out-of-range and non-integer values are rejected', () => {
  assert.throws(() => encodeSetting('filter', 0), RangeError);
  assert.throws(() => encodeSetting('filter', 51), RangeError);
  assert.throws(() => encodeSetting('scale', 13), RangeError);
  assert.throws(() => encodeSetting('root', 1.5), RangeError);
  assert.throws(() => encodeSetting('nope', 1));
});
test('13 scales', () => assert.strictEqual(SCALES.length, 13));
test('decode note on/off, cc90, pitch bend', () => {
  assert.deepStrictEqual(decode([0x90, 60, 100]), { type: 'noteOn', ch: 1, note: 60, vel: 100 });
  assert.strictEqual(decode([0x91, 60, 0]).type, 'noteOff');
  assert.deepStrictEqual(decode([0x81, 62, 64]), { type: 'noteOff', ch: 2, note: 62, vel: 64 });
  assert.deepStrictEqual(decode([0xB0, 90, 127]), { type: 'cc', ch: 1, cc: 90, value: 127 });
  assert.strictEqual(decode([0xE1, 0, 64]).value, 8192);
});
