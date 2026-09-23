const config = require('../config');

// api.policeroleplay.community/v1 was deprecated and shut off — the API now
// lives at api.erlc.gg/v2. Note: v2 consolidated everything into a single
// /server response (Players, Queue, Staff, etc. all come back together) —
// there is no separate /server/queue endpoint anymore like there was in v1.
const BASE_URL = 'https://api.erlc.gg/v2';

async function erlcFetch(pathname, options = {}) {
  if (!config.erlcServerKey) {
    throw new Error('PRC_SERVER_KEY is not set in .env — ERLC features are disabled until it is.');
  }

  const res = await fetch(`${BASE_URL}${pathname}`, {
    method: options.method ?? 'GET',
    headers: {
      'Server-Key': config.erlcServerKey,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: options.body,
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`ERLC API request to ${pathname} failed: ${res.status} ${res.statusText}${body ? ` — ${body}` : ''}`);
  }

  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function getServerStatus() {
  return erlcFetch('/server');
}

async function getQueue() {
  const status = await getServerStatus();
  return Array.isArray(status.Queue) ? status.Queue : [];
}

async function runCommand(commandString) {
  return erlcFetch('/server/command', {
    method: 'POST',
    body: JSON.stringify({ command: commandString }),
  });
}

module.exports = { getServerStatus, getQueue, runCommand };
