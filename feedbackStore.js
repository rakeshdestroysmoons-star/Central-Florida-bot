const fs = require('node:fs');
const path = require('node:path');

const FILE_PATH = path.join(__dirname, '..', 'data', 'feedback.json');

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

function getFeedbackList(targetId) {
  const data = readAll();
  return data[targetId] ?? [];
}

function addFeedback(targetId, entry) {
  const data = readAll();
  if (!data[targetId]) data[targetId] = [];
  data[targetId].push(entry);
  writeAll(data);

  const list = data[targetId];
  const avg = list.reduce((sum, e) => sum + e.rating, 0) / list.length;
  return { avg, count: list.length };
}

function findEntryByMessageId(messageId) {
  const data = readAll();
  for (const targetId of Object.keys(data)) {
    const entry = data[targetId].find(e => e.messageId === messageId);
    if (entry) return { targetId, entry };
  }
  return null;
}

function removeFeedbackByMessageId(targetId, messageId) {
  const data = readAll();
  if (!data[targetId]) return false;
  const before = data[targetId].length;
  data[targetId] = data[targetId].filter(e => e.messageId !== messageId);
  writeAll(data);
  return data[targetId].length < before;
}

function getAverage(targetId) {
  const list = getFeedbackList(targetId);
  if (list.length === 0) return { avg: 0, count: 0 };
  const avg = list.reduce((sum, e) => sum + e.rating, 0) / list.length;
  return { avg, count: list.length };
}

module.exports = { getFeedbackList, addFeedback, findEntryByMessageId, removeFeedbackByMessageId, getAverage };
