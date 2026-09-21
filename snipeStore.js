const { snipeRetentionMs } = require('../config');

// channelId -> array of deleted messages, newest first
const store = new Map();

function addSnipe(channelId, entry) {
  const list = store.get(channelId) ?? [];
  list.unshift({ ...entry, timestamp: Date.now() });
  store.set(channelId, list);
}

function getSnipes(channelId) {
  prune(channelId);
  return store.get(channelId) ?? [];
}

function clearSnipes(channelId) {
  store.delete(channelId);
}

function prune(channelId) {
  const list = store.get(channelId);
  if (!list) return;
  const cutoff = Date.now() - snipeRetentionMs;
  const fresh = list.filter(entry => entry.timestamp >= cutoff);
  if (fresh.length) {
    store.set(channelId, fresh);
  } else {
    store.delete(channelId);
  }
}

function startCleanupInterval() {
  setInterval(() => {
    for (const channelId of store.keys()) prune(channelId);
  }, 10 * 60 * 1000);
}

module.exports = { addSnipe, getSnipes, clearSnipes, startCleanupInterval };
