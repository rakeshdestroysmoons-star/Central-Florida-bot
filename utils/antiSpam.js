const { PermissionFlagsBits } = require('discord.js');
const config = require('../config');
const { hasRankOrHigher } = require('./rankCheck');
const { banUser, isExemptUserId, statusText } = require('./securityActions');
const { sendSecurityAlert } = require('./securityLog');

const activity = new Map();         // `${guildId}:${userId}` -> { msgs: [timestamps], mentions: [{ at, n }] }
const recentlyPunished = new Map(); // key -> timestamp

function isStaff(member) {
  const p = member.permissions;
  if (p.has(PermissionFlagsBits.Administrator)) return true;
  if (p.has(PermissionFlagsBits.ManageMessages)) return true;
  if (p.has(PermissionFlagsBits.ManageGuild)) return true;
  if (config.juniorModRoleId && hasRankOrHigher(member, config.juniorModRoleId)) return true;
  return false;
}

// Call on every guild message. Returns true if the author was caught (caller should stop processing the message).
async function handleMessage(message) {
  if (!message.guild || message.author.bot || message.webhookId || !message.member) return false;

  const member = message.member;
  if (isExemptUserId(message.guild, member.id) || isStaff(member)) return false;

  const cfg = config.security.spam;
  const key = `${message.guild.id}:${member.id}`;

  // Ban already in flight for this user - swallow their messages.
  if (recentlyPunished.has(key)) return !config.securityDryRun;

  const now = Date.now();
  const entry = activity.get(key) ?? { msgs: [], mentions: [] };

  entry.msgs = entry.msgs.filter(t => now - t <= cfg.windowMs);
  entry.msgs.push(now);

  const mentionIds = new Set([
    ...message.mentions.users.filter(u => !u.bot && u.id !== member.id).keys(),
    ...message.mentions.roles.keys(),
  ]);

  entry.mentions = entry.mentions.filter(m => now - m.at <= cfg.mentionWindowMs);
  if (mentionIds.size) entry.mentions.push({ at: now, n: mentionIds.size });

  activity.set(key, entry);

  let reason = null;
  const mentionTotal = entry.mentions.reduce((sum, m) => sum + m.n, 0);

  if (entry.msgs.length >= cfg.messageThreshold) {
    reason = `Message flood: ${entry.msgs.length} messages in ${cfg.windowMs / 1000}s`;
  } else if (mentionIds.size >= cfg.mentionThreshold) {
    reason = `Mention spam: ${mentionIds.size} mentions in one message`;
  } else if (mentionTotal >= cfg.mentionWindowTotal) {
    reason = `Mention spam: ${mentionTotal} mentions in ${cfg.mentionWindowMs / 1000}s`;
  }

  if (!reason) return false;

  // Caught.
  activity.delete(key);
  recentlyPunished.set(key, now);
  setTimeout(() => recentlyPunished.delete(key), 30 * 1000);

  const res = await banUser(message.guild, member.id, `Anti-spam: ${reason}`, cfg.deleteMessageSeconds);

  await sendSecurityAlert(message.guild, {
    title: '🛑 Spammer caught',
    color: 0xE67E22,
    fields: [
      { name: 'User', value: `${member.user.tag} (${member.id})\n<@${member.id}>`, inline: true },
      { name: 'Channel', value: `<#${message.channel.id}>`, inline: true },
      { name: 'Reason', value: reason },
      { name: 'Last message', value: (message.content || '*no text*').slice(0, 300) },
      { name: 'Action', value: statusText(res, 'banned') },
    ],
  });

  return res.ok === true;
}

// Clean out stale tracking so the maps don't grow forever.
setInterval(() => {
  const cutoff = Date.now() - 60 * 1000;
  for (const [key, entry] of activity) {
    const last = Math.max(entry.msgs[entry.msgs.length - 1] ?? 0, entry.mentions[entry.mentions.length - 1]?.at ?? 0);
    if (last < cutoff) activity.delete(key);
  }
}, 60 * 1000).unref();

module.exports = { handleMessage };
