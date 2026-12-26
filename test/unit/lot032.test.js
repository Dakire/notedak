'use strict';
// Changement de nom NoteDock -> NoteDak : ce qui doit suivre, et ce qui ne doit surtout pas changer.
const test = require('node:test');
const assert = require('node:assert/strict');
const { migrateLoginItem } = require('../../src/main/login');
const pkg = require('../../package.json');

const DIR = 'C:\\Users\\x\\AppData\\Local\\Programs\\NoteDock\\';
const logger = { info() {}, warn() {} };
function fakeApp(items, isPackaged = true) {
  const set = [];
  return { isPackaged, set, getLoginItemSettings: ({ path }) => ({ launchItems: items.filter(i => i.path.toLowerCase() === path.toLowerCase()) }), setLoginItemSettings: o => set.push(o) };
}
const item = o => ({ name: 'dev.notedock.app', path: `${DIR}NoteDock.exe`, args: [], scope: 'user', enabled: true, ...o });
const run = (app, o) => migrateLoginItem({ app, logger, platform: 'win32', env: {}, execPath: `${DIR}NoteDak.exe`, ...o });

test('lot032 démarrage : l’entrée de NoteDock.exe vise NoteDak.exe, état du Gestionnaire des tâches gardé', () => {
  for (const enabled of [true, false]) {
    const app = fakeApp([item({ enabled })]);
    assert.equal(run(app), true);
    assert.deepEqual(app.set, [{ openAtLogin: true, enabled, name: 'dev.notedock.app', path: `${DIR}NoteDak.exe` }]);
  }
});

test('lot032 démarrage : retrouvé aussi quand l’installateur a ajouté un sous-dossier NoteDak', () => {
  const app = fakeApp([item()]);
  assert.equal(run(app, { execPath: `${DIR}NoteDak\\NoteDak.exe` }), true);
  assert.equal(app.set[0].path, `${DIR}NoteDak\\NoteDak.exe`);
});

test('lot032 démarrage : rien d’écrit sans ancienne entrée, en développement, en version portable ou hors Windows', () => {
  for (const [app, o] of [[fakeApp([]), {}], [fakeApp([item()], false), {}], [fakeApp([item()]), { env: { PORTABLE_EXECUTABLE_FILE: 'x' } }], [fakeApp([item()]), { platform: 'darwin' }]]) {
    assert.equal(run(app, o), false); assert.deepEqual(app.set, []);
  }
});

test('lot032 identité : nouveau nom affiché, identifiant inchangé (la mise à jour remplace l’ancienne version)', () => {
  assert.equal(pkg.productName, 'NoteDak'); assert.equal(pkg.build.productName, 'NoteDak');
  assert.equal(pkg.build.appId, 'dev.notedock.app');
});

test('lot032 données : le dossier est fixé sous l’ancien nom, avant que le nouveau ne soit appliqué', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../src/main/index.js'), 'utf8');
  const at = s => { const i = src.indexOf(s); assert.notEqual(i, -1, s); return i; };
  assert.ok(at("app.setName('NoteDock')") < at("app.getPath('userData')"));
  assert.ok(at("app.getPath('userData')") < at("app.setPath('userData', userData)"));
  assert.ok(at("app.setPath('userData', userData)") < at("app.setName('NoteDak')"));
});
