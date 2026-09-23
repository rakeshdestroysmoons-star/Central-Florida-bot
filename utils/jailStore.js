const fs = require('node:fs');
const path = require('node:path');

const FILE_PATH = path.join(__dirname, '..', 'data', 'jailed.json');

function readAll() {
  try {
    const raw = fs.readFileSync(FILE_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writeAll(data) {
  fs.writeFileSync(FILE_PATH, JSON.stringify(data, null, 2));
}

function key(guildId, userId) {
  return `${guildId}:${userId}`;
}

function isJailed(guildId, userId) {
  const data = readAll();
  return Boolean(data[key(guildId, userId)]);
}

function saveJail(guildId, userId, roleIds) {
  const data = readAll();
  data[key(guildId, userId)] = roleIds;
  writeAll(data);
}

function getJail(guildId, userId) {
  const data = readAll();
  return data[key(guildId, userId)] ?? null;
}

function clearJail(guildId, userId) {
  const data = readAll();
  delete data[key(guildId, userId)];
  writeAll(data);
}

module.exports = { isJailed, saveJail, getJail, clearJail };
