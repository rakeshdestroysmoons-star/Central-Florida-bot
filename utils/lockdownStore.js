const fs = require('node:fs');
const path = require('node:path');
require('./dataDir');

const FILE_PATH = path.join(__dirname, '..', 'data', 'lockdown.json');

function readAll() {
  try {
    return JSON.parse(fs.readFileSync(FILE_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function writeAll(data) {
  fs.writeFileSync(FILE_PATH, JSON.stringify(data, null, 2));
}

function getLockdown(guildId) {
  return readAll()[guildId] ?? null;
}

function saveLockdown(guildId, record) {
  const data = readAll();
  data[guildId] = record;
  writeAll(data);
}

function clearLockdown(guildId) {
  const data = readAll();
  delete data[guildId];
  writeAll(data);
}

module.exports = { getLockdown, saveLockdown, clearLockdown };
