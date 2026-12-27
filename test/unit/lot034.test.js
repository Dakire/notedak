'use strict';
// Liaison Win32 réelle (koffi) : les autres tests de la réservation d'espace utilisent une imitation, qui ne verrait pas
// un changement de comportement de koffi. Lecture seule : rien n'est enregistré auprès du bureau, aucune fenêtre ne bouge.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadNative } = require('../../src/main/appbar-win32');

const win = { skip: process.platform !== 'win32' && 'propre à Windows' };
let native0 = null; // chargée une seule fois, comme dans l'application (koffi refuse deux types du même nom)
const load = () => { if (native0) return native0; const warns = []; native0 = loadNative({ warn: (...a) => warns.push(a) }); assert.deepEqual(warns, []); assert.ok(native0); return native0; };

test('lot034 koffi réel : SHAppBarMessage reçoit et rend le rectangle, état de notification lu', win, () => {
  const native = load(), hwnd = Buffer.alloc(8);
  for (let i = 0; i < 200; i++) {
    const rc = native.queryPos(hwnd, 0, { left: 0, top: 0, right: 400, bottom: 600 });
    for (const k of ['left', 'top', 'right', 'bottom']) assert.ok(Number.isInteger(rc[k]), `${k} = ${rc[k]}`);
    assert.ok(rc.right > rc.left && rc.bottom > rc.top, JSON.stringify(rc));
  }
  const s = native.notificationState();
  assert.ok(Number.isInteger(s) && s >= 0 && s <= 7, String(s));
});

test('lot034 koffi réel : WINDOWPOS lue et modifiée en mémoire (déplacement appliqué par Windows)', win, () => {
  const native = load();
  // WINDOWPOS 64 bits : hwnd, after (8 octets chacun), puis x, y, cx, cy, flags (4 octets chacun)
  const pos = Buffer.alloc(40), lp = Buffer.alloc(8);
  [-1200, 30, 400, 900].forEach((v, i) => pos.writeInt32LE(v, 16 + i * 4));
  pos.writeUInt32LE(0x14, 32);
  lp.writeBigUInt64LE(BigInt(require('koffi').address(pos)));
  assert.deepEqual(native.readPos(lp), { x: -1200, y: 30, cx: 400, cy: 900, flags: 0x14 });
  native.writePos(lp, { x: 5, y: -6, cx: 701, cy: 802 });
  assert.deepEqual(native.readPos(lp), { x: 5, y: -6, cx: 701, cy: 802, flags: 0x14 });
});
