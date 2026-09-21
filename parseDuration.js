const UNIT_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
};

const MAX_TIMEOUT_MS = 28 * UNIT_MS.d;

function parseDuration(input) {
  if (!input) return null;
  const regex = /(\d+)\s*(s|m|h|d|w)/gi;
  let match;
  let totalMs = 0;
  let matched = false;

  while ((match = regex.exec(input)) !== null) {
    matched = true;
    const amount = parseInt(match[1], 10);
    const unit = match[2].toLowerCase();
    totalMs += amount * UNIT_MS[unit];
  }

  if (!matched) return null;
  return totalMs;
}

function formatDuration(ms) {
  const days = Math.floor(ms / UNIT_MS.d);
  const hours = Math.floor((ms % UNIT_MS.d) / UNIT_MS.h);
  const minutes = Math.floor((ms % UNIT_MS.h) / UNIT_MS.m);
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  return parts.length ? parts.join(' ') : '0m';
}

module.exports = { parseDuration, formatDuration, MAX_TIMEOUT_MS };
