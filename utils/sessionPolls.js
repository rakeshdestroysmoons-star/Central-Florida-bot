const activePolls = new Map();

function createPoll(messageId, { votesNeeded, autostart, guildId, channelId }) {
  activePolls.set(messageId, { votesNeeded, autostart, voters: new Set(), guildId, channelId, completed: false });
}

function getPoll(messageId) {
  return activePolls.get(messageId) ?? null;
}

function toggleVote(messageId, userId) {
  const poll = activePolls.get(messageId);
  if (!poll) return null;

  if (poll.voters.has(userId)) {
    poll.voters.delete(userId);
  } else {
    poll.voters.add(userId);
  }
  return poll;
}

function markCompleted(messageId) {
  const poll = activePolls.get(messageId);
  if (poll) poll.completed = true;
}

module.exports = { createPoll, getPoll, toggleVote, markCompleted };
