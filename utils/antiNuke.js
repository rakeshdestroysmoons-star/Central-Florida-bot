const { AuditLogEvent } = require('discord.js');
const config = require('../config');
const { kickUser, isExemptUserId, statusText } = require('./securityActions');
const { sendSecurityAlert } = require('./securityLog');

// channelId -> parentId. Kept even after a channel is deleted so we can tell if a deleted channel was a ticket.
const channelParents = new Map();

// `${guildId}:${executorId}:${type}` -> Map(targetId -> timestamp)
const buckets = new Map();

// `${guildId}:${executorId}` already punished recently
const punished = new Set();

function trackChannel(channel) {
  if (channel?.id) channelParents.set(channel.id, channel.parentId ?? null);
}

function primeChannelCache(client) {
  for (const guild of client.guilds.cache.values()) {
    for (const channel of guild.channels.cache.values()) trackChannel(channel);
  }
}

function ticketCategoryIds() {
  return [
    config.affairsTicketsCategoryId,
    config.generalTicketsCategoryId,
    config.commandTicketsCategoryId,
  ].filter(Boolean);
}

// Ticket channels get created/moved/deleted constantly by staff + ticketbot - never count them.
function isTicketChannel(channelId, entry) {
  const ids = ticketCategoryIds();
  if (!ids.length) return false;
  if (ids.includes(channelParents.get(channelId))) return true;

  const parentChange = entry.changes?.find(c => c.key === 'parent_id');
  return Boolean(parentChange && (ids.includes(parentChange.old) || ids.includes(parentChange.new)));
}

// Adds a target to the executor's bucket and returns how many DISTINCT targets are inside the window.
function addToBucket(guildId, executorId, type, targetId) {
  const key = `${guildId}:${executorId}:${type}`;
  const now = Date.now();
  const windowMs = config.security.nuke.windowMs;

  const map = buckets.get(key) ?? new Map();
  for (const [id, at] of map) {
    if (now - at > windowMs) map.delete(id);
  }
  map.set(targetId, now);
  buckets.set(key, map);

  return map.size;
}

function clearBuckets(guildId, executorId) {
  for (const type of ['roles', 'channels', 'perms']) {
    buckets.delete(`${guildId}:${executorId}:${type}`);
  }
}

// Hook this to Events.GuildAuditLogEntryCreate
async function handleAuditEntry(entry, guild) {
  const cfg = config.security.nuke;
  const executorId = entry.executorId;
  if (!executorId || !entry.targetId) return;

  let type = null;
  let label = '';

  switch (entry.action) {
    case AuditLogEvent.RoleDelete:
      type = 'roles';
      label = 'deleted a role';
      break;
    case AuditLogEvent.ChannelDelete:
      type = 'channels';
      label = 'deleted a channel';
      break;
    case AuditLogEvent.ChannelUpdate:
      if (entry.changes?.some(c => c.key === 'position' || c.key === 'parent_id')) {
        type = 'channels';
        label = 'moved a channel';
      }
      break;
    case AuditLogEvent.ChannelOverwriteCreate:
    case AuditLogEvent.ChannelOverwriteUpdate:
    case AuditLogEvent.ChannelOverwriteDelete:
      type = 'perms';
      label = 'changed channel permissions';
      break;
    default:
      return;
  }

  if (!type) return;
  if (isExemptUserId(guild, executorId)) return;

  const executorUser = entry.executor ?? await guild.client.users.fetch(executorId).catch(() => null);
  if (executorUser?.bot && cfg.ignoreBots) return;

  if (type !== 'roles' && isTicketChannel(entry.targetId, entry)) return;

  const count = addToBucket(guild.id, executorId, type, entry.targetId);

  const trigger = {
    roles: cfg.roleDeleteTrigger,
    channels: cfg.channelTrigger,
    perms: cfg.permChangeTrigger,
  }[type];

  if (count < trigger) return;

  const punishKey = `${guild.id}:${executorId}`;
  if (punished.has(punishKey)) return;
  punished.add(punishKey);
  setTimeout(() => punished.delete(punishKey), 60 * 1000);
  clearBuckets(guild.id, executorId);

  const summary = {
    roles: `Deleted ${count} roles within ${cfg.windowMs / 1000}s`,
    channels: `Deleted/moved ${count} channels within ${cfg.windowMs / 1000}s`,
    perms: `Changed permissions on ${count} channels within ${cfg.windowMs / 1000}s`,
  }[type];

  const res = await kickUser(guild, executorId, `Anti-nuke: ${summary}`);

  await sendSecurityAlert(guild, {
    title: '☢️ Anti-nuke triggered',
    color: 0xE74C3C,
    description: `<@${executorId}> kept going: they ${label} and hit the limit.`,
    fields: [
      { name: 'User', value: `${executorUser?.tag ?? 'Unknown'} (${executorId})`, inline: true },
      { name: 'Trigger', value: summary },
      { name: 'Action', value: statusText(res, 'kicked') },
      { name: 'Reminder', value: 'Check the audit log and undo whatever they changed. Consider stripping their roles before they rejoin.' },
    ],
  });
}

module.exports = { handleAuditEntry, trackChannel, primeChannelCache };
