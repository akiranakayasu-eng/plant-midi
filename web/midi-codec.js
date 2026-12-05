// Pure MIDI encode/decode for the plant instrument (see docs/midi-spec.md). No DOM.
// 本機の MIDI 符号化・復号（DOM 非依存）。仕様は docs/midi-spec.md。
(function (root) {
  'use strict';
  // Settings are always received on channel 1 (spec). / 設定は常に ch1 で受信。
  const SETTINGS = [
    { cc: 102, key: 'filter', min: 1, max: 50, def: 5, ja: '入力フィルタ', en: 'Input filter' },
    { cc: 103, key: 'maxVel', min: 1, max: 127, def: 100, ja: '最大ベロシティ', en: 'Max velocity' },
    { cc: 104, key: 'minVel', min: 1, max: 127, def: 40, ja: '最小ベロシティ', en: 'Min velocity' },
    { cc: 105, key: 'humanize', min: 0, max: 1, def: 0, ja: 'ヒューマナイズ', en: 'Humanize', toggle: true },
    { cc: 106, key: 'hold', min: 1, max: 127, def: 25, ja: 'ノート長 (×20ms)', en: 'Note hold (×20 ms)' },
    { cc: 107, key: 'repeat', min: 0, max: 127, def: 10, ja: '同じ音の最小間隔 (×20ms)', en: 'Min repeat (×20 ms)' },
    { cc: 108, key: 'scale', min: 0, max: 12, def: 0, ja: 'スケール', en: 'Scale', scale: true },
    { cc: 109, key: 'root', min: 0, max: 127, def: 60, ja: 'ルート音', en: 'Root note' },
    { cc: 110, key: 'range', min: 0, max: 127, def: 36, ja: '音域 (半音)', en: 'Range (semitones)' },
    { cc: 111, key: 'mute', min: 0, max: 1, def: 0, ja: 'ミュート', en: 'Mute', toggle: true },
    { cc: 112, key: 'plantCh', min: 1, max: 16, def: 1, ja: '植物チャンネル', en: 'Plant channel' },
    { cc: 113, key: 'lightCh', min: 1, max: 16, def: 2, ja: '光チャンネル', en: 'Light channel' },
    { cc: 114, key: 'lightMode', min: 0, max: 1, def: 0, ja: '光モード (0 Note / 1 Bend)', en: 'Light mode (0 Note / 1 Bend)' }
  ];
  const SCALES = ['Major', 'Natural minor', 'Chromatic', 'Pentatonic major', 'Pentatonic minor',
    'Mixolydian', 'Dorian', 'Minor blues', 'Hirajoshi', 'Whole tone', 'Lydian', 'Phrygian', 'Harmonic minor'];

  function find(key) {
    const s = SETTINGS.find(x => x.key === key || x.cc === key);
    if (!s) throw new Error('unknown setting: ' + key);
    return s;
  }
  // Returns [status, cc, value] for a settings Control Change on channel 1.
  function encodeSetting(key, value) {
    const s = find(key);
    if (!Number.isInteger(value) || value < s.min || value > s.max)
      throw new RangeError(s.key + ' must be an integer ' + s.min + '–' + s.max);
    return [0xB0, s.cc, value];
  }
  // Decode one short MIDI message. Channel is 1-based.
  function decode(bytes) {
    const st = bytes[0], type = st & 0xF0, ch = (st & 0x0F) + 1;
    if (type === 0x90 && bytes[2] > 0) return { type: 'noteOn', ch, note: bytes[1], vel: bytes[2] };
    if (type === 0x80 || type === 0x90) return { type: 'noteOff', ch, note: bytes[1], vel: bytes[2] || 0 };
    if (type === 0xB0) return { type: 'cc', ch, cc: bytes[1], value: bytes[2] };
    if (type === 0xE0) return { type: 'pitchBend', ch, value: (bytes[2] << 7) | bytes[1] };
    return { type: 'other', ch };
  }
  const api = { SETTINGS, SCALES, encodeSetting, decode };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MidiCodec = api;
})(typeof self !== 'undefined' ? self : this);
