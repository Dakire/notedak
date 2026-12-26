'use strict';
const path = require('path');

/**
 * L'application s'appelait NoteDock : sous Windows, l'entrée « lancer au démarrage » vise encore l'ancien NoteDock.exe,
 * que la mise à jour a retiré. On la fait pointer vers l'exécutable actuel, en gardant l'état choisi dans le
 * Gestionnaire des tâches (activée ou non). Sans ancienne entrée : rien n'est écrit.
 */
function migrateLoginItem({ app, logger, platform = process.platform, env = process.env, execPath = process.execPath }) {
  if (platform !== 'win32' || !app.isPackaged || env.PORTABLE_EXECUTABLE_FILE) return false;
  try {
    // Mise à jour automatique : même dossier. Installateur lancé à la main : il ajoute un sous-dossier « NoteDak ».
    const dir = path.win32.dirname(execPath);
    const item = [dir, path.win32.dirname(dir)].map(d => path.win32.join(d, 'NoteDock.exe'))
      .flatMap(old => (app.getLoginItemSettings({ path: old }).launchItems || []).filter(i => i.path.toLowerCase() === old.toLowerCase()))
      .find(i => i.scope === 'user');
    if (!item) return false;
    app.setLoginItemSettings({ openAtLogin: true, enabled: item.enabled, name: item.name, path: execPath });
    logger.info('lancement au démarrage : entrée mise à jour après le changement de nom');
    return true;
  } catch (e) { logger.warn('login item (changement de nom)', e); return false; }
}

module.exports = { migrateLoginItem };
