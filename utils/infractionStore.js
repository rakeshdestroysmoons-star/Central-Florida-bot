const fs = require('node:fs');
const path = require('node:path');

const FILE_PATH = path.join(__dirname, '..', 'data', 'infractions.json');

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

function saveInfraction(messageId, record) {
  const data = readAll();
  data[messageId] = record;
  writeAll(data);
}

function getInfraction(messageId) {
  const data = readAll();
  return data[messageId] ?? null;
}

function updateInfraction(messageId, updates) {
  const data = readAll();
  if (!data[messageId]) return null;
  data[messageId] = { ...data[messageId], ...updates };
  writeAll(data);
  return data[messageId];
}

function deleteInfraction(messageId) {
  const data = readAll();
  delete data[messageId];
  writeAll(data);
}

function getInfractionsByTarget(targetId) {
  const data = readAll();
  return Object.entries(data)
    .filter(([, record]) => record.targetId === targetId)
    .map(([messageId, record]) => ({ messageId, ...record }))
    .sort((a, b) => b.timestamp - a.timestamp);
}

module.exports = { saveInfraction, getInfraction, updateInfraction, deleteInfraction, getInfractionsByTarget };