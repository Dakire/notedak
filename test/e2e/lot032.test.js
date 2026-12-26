'use strict';
// Changement de nom : NoteDak affiché, dossier de données de NoteDock conservé (Electron réel).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { launch, closeApp, tmpDir } = require('./helpers');

test('lot032 nom NoteDak, données toujours lues et écrites dans le dossier indiqué', async () => {
  const dir = tmpDir();
  const { app } = await launch(dir);
  try {
    const r = await app.evaluate(({ app: a }) => ({ name: a.getName(), dir: a.getPath('userData') }));
    assert.equal(r.name, 'NoteDak');
    assert.equal(fs.realpathSync(r.dir), fs.realpathSync(dir));
    assert.ok(fs.existsSync(path.join(dir, 'logs', 'main.log')));
  } finally { await closeApp(app); }
});
