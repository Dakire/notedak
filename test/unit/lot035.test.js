'use strict';
// Journal technique : un message reformulé pour l'utilisateur garde la trace de l'erreur d'origine.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createLogger } = require('../../src/main/logger');
const { createStorage } = require('../../src/main/storage');

test('lot035 journal : la cause d’une écriture refusée (disque plein) est notée avec son code', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'notedak-lot035-'));
  const full = Object.assign(new Error('no space left on device'), { code: 'ENOSPC' });
  const storage = createStorage(dir, { fsp: { ...fs.promises, open: async () => { throw full; } } });
  const err = await storage.save('{"v":13}').then(() => null, e => e);
  assert.match(err.message, /Disque plein/);
  assert.equal(err.cause, full);
  const logger = createLogger(path.join(dir, 'logs'));
  logger.error('save', err);
  logger.error('simple', new Error('sans cause'));
  const text = fs.readFileSync(logger.file, 'utf8');
  assert.match(text, /Disque plein[\s\S]*Cause : ENOSPC no space left on device/);
  assert.equal(text.split('Cause :').length, 2, 'rien d’ajouté sans cause');
});
