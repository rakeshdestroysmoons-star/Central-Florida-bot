const fs = require('node:fs');
const path = require('node:path');

const FILE_PATH = path.join(__dirname, '..', 'data', 'suggestions.json');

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

function saveSuggestion(messageId, record) {
  const data = readAll();
  data[messageId] = record;
  writeAll(data);
}

function getSuggestion(messageId) {
  const data = readAll();
  return data[messageId] ?? null;
}

function toggleVote(messageId, userId, direction) {
  const data = readAll();
  const record = data[messageId];
  if (!record) return null;

  record.upvotes = record.upvotes ?? [];
  record.downvotes = record.downvotes ?? [];

  if (direction === 'up') {
    if (record.upvotes.includes(userId)) {
      record.upvotes = record.upvotes.filter(id => id !== userId);
    } else {
      record.upvotes.push(userId);
      record.downvotes = record.downvotes.filter(id => id !== userId);
    }
  } else {
    if (record.downvotes.includes(userId)) {
      record.downvotes = record.downvotes.filter(id => id !== userId);
    } else {
      record.downvotes.push(userId);
      record.upvotes = record.upvotes.filter(id => id !== userId);
    }
  }

  writeAll(data);
  return record;
}

function markReviewed(messageId, { result, response, reviewerId }) {
  const data = readAll();
  if (!data[messageId]) return null;
  data[messageId].reviewed = true;
  data[messageId].result = result;
  data[messageId].response = response;
  data[messageId].reviewerId = reviewerId;
  writeAll(data);
  return data[messageId];
}

module.exports = { saveSuggestion, getSuggestion, toggleVote, markReviewed };
