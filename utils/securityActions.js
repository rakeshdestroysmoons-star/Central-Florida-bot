const config = require('../config');

// The bot, the server owner, and anyone in SECURITY_EXEMPT_USER_IDS are never touched.
function isExemptUserId(guild, userId) {
  if (userId === guild.client.user.id) return true;
  if (userId === guild.ownerId) return true;
  return config.securityExemptUserIds.includes(userId);
}

async function getMember(guild, userId) {
  return guild.members.cache.get(userId) ?? await guild.members.fetch(userId).catch(() => null);
}

async function banUser(guild, userId, reason, deleteSeconds = 0) {
  if (config.securityDryRun) return { ok: false, dryRun: true };

  try {
    const member = await getMember(guild, userId);
    if (member && !member.bannable) {
      return { ok: false, error: "I can't ban them (their role is at or above mine)." };
    }
    await guild.members.ban(userId, { reason, deleteMessageSeconds: deleteSeconds });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function kickUser(guild, userId, reason) {
  if (config.securityDryRun) return { ok: false, dryRun: true };

  try {
    const member = await getMember(guild, userId);
    if (!member) return { ok: false, error: 'They are no longer in the server.' };
    if (!member.kickable) {
      return { ok: false, error: "I can't kick them (their role is at or above mine)." };
    }
    await member.kick(reason);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function statusText(result, verb) {
  if (result.dryRun) return `🧪 DRY RUN - would have ${verb} them (nothing actually happened)`;
  if (result.ok) return `✅ ${verb[0].toUpperCase()}${verb.slice(1)}`;
  return `⚠️ Failed to ${verb.replace(/ed$/, '')}: ${result.error ?? 'unknown error'}`;
}

module.exports = { isExemptUserId, banUser, kickUser, statusText };
