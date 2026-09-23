const fs = require('node:fs');
const path = require('node:path');

const FILE_PATH = path.join(__dirname, '..', 'data', 'erlcStats.json');

const DEFAULTS = {
  largestQueue: 0,
  longestSessionMs: 0,
  currentSessionStart: null,
  sessionMaxPlayers: 0,
  sessionMaxQueue: 0,
  sessionStartMemberCount: null,
};

function readStats() {
  try {
    return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(FILE_PATH, 'utf8')) };
  } catch {
    return { ...DEFAULTS };
  }
}

function writeStats(stats) {
  fs.writeFileSync(FILE_PATH, JSON.stringify(stats, null, 2));
}

function recordQueueSize(size) {
  const stats = readStats();
  if (size > stats.largestQueue) {
    stats.largestQueue = size;
    writeStats(stats);
  }
}

function recordLiveCounts(currentPlayers, queueSize) {
  const stats = readStats();
  let changed = false;

  if (typeof queueSize === 'number' && queueSize > stats.largestQueue) {
    stats.largestQueue = queueSize;
    changed = true;
  }

  if (stats.currentSessionStart) {
    if (typeof currentPlayers === 'number' && currentPlayers > stats.sessionMaxPlayers) {
      stats.sessionMaxPlayers = currentPlayers;
      changed = true;
    }
    if (typeof queueSize === 'number' && queueSize > stats.sessionMaxQueue) {
      stats.sessionMaxQueue = queueSize;
      changed = true;
    }
  }

  if (changed) writeStats(stats);
}

function startSession(memberCount = null) {
  const stats = readStats();
  stats.currentSessionStart = Date.now();
  stats.sessionMaxPlayers = 0;
  stats.sessionMaxQueue = 0;
  stats.sessionStartMemberCount = memberCount;
  writeStats(stats);
}

function endSession(currentMemberCount = null) {
  const stats = readStats();
  if (!stats.currentSessionStart) {
    return { durationMs: 0, maxPlayers: stats.sessionMaxPlayers, maxQueue: stats.sessionMaxQueue, membersGained: 0 };
  }

  const durationMs = Date.now() - stats.currentSessionStart;
  if (durationMs > stats.longestSessionMs) {
    stats.longestSessionMs = durationMs;
  }

  const membersGained = (currentMemberCount != null && stats.sessionStartMemberCount != null)
    ? currentMemberCount - stats.sessionStartMemberCount
    : 0;

  const result = {
    durationMs,
    maxPlayers: stats.sessionMaxPlayers,
    maxQueue: stats.sessionMaxQueue,
    membersGained,
  };

  stats.currentSessionStart = null;
  stats.sessionStartMemberCount = null;
  writeStats(stats);

  return result;
}

function getStats() {
  return readStats();
}

module.exports = { recordQueueSize, recordLiveCounts, startSession, endSession, getStats };
