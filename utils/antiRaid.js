const config = require('../config');
const { banUser, isExemptUserId, statusText } = require('./securityActions');
const { sendSecurityAlert } = require('./securityLog');
const { lockdownGuild } = require('./lockdown');

const recentJoins = new Map(); // guildId -> [{ id, tag, at }]
const raidMode = new Map();    // guildId -> { until, banned, failed, wouldBan }

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function isRaidMode(guildId) {
  const state = raidMode.get(guildId);
  return Boolean(state && Date.now() < state.until);
}

// Call on every GuildMemberAdd. Returns true if this member was banned (so the caller can skip welcome messages etc).
async function handleJoin(member) {
  if (member.user.bot) return false;

  const guild = member.guild;
  if (isExemptUserId(guild, member.id)) return false;

  const cfg = config.security.raid;
  const now = Date.now();

  // Raid mode already active: anyone who joins gets banned straight away.
  const active = raidMode.get(guild.id);
  if (active && now < active.until) {
    const res = await banUser(guild, member.id, 'Anti-raid: joined during raid mode');
    if (res.ok) active.banned += 1;
    else if (res.dryRun) active.wouldBan += 1;
    else active.failed += 1;
    console.log(`[security] Raid mode: ${member.user.tag} -> ${res.ok ? 'banned' : res.dryRun ? 'dry run' : `failed (${res.error})`}`);
    return res.ok === true;
  }

  // Track recent joins
  const joins = (recentJoins.get(guild.id) ?? []).filter(j => now - j.at <= cfg.joinWindowMs);
  joins.push({ id: member.id, tag: member.user.tag, at: now });
  recentJoins.set(guild.id, joins);

  if (joins.length < cfg.joinThreshold) return false;

  // RAID DETECTED
  recentJoins.delete(guild.id);
  const state = { until: now + cfg.raidModeMs, banned: 0, failed: 0, wouldBan: 0 };
  raidMode.set(guild.id, state);

  const lines = [];
  let thisMemberBanned = false;

  for (const j of joins) {
    const res = await banUser(guild, j.id, `Anti-raid: ${joins.length} joins in ${cfg.joinWindowMs / 1000}s`);
    lines.push(`${res.ok ? '✅' : res.dryRun ? '🧪' : '⚠️'} ${j.tag} (${j.id})${res.error ? ` - ${res.error}` : ''}`);
    if (j.id === member.id && res.ok) thisMemberBanned = true;
    await sleep(250);
  }

  let lockdownNote = 'Auto-lockdown: off';
  if (cfg.autoLockdown && !config.securityDryRun) {
    try {
      const result = await lockdownGuild(guild, { reason: 'Anti-raid auto lockdown', by: 'Anti-raid system' });
      lockdownNote = result.alreadyLocked
        ? 'Auto-lockdown: server was already locked'
        : `Auto-lockdown: locked ${result.locked} channel(s)`;
    } catch (err) {
      lockdownNote = `Auto-lockdown FAILED: ${err.message}`;
    }
  } else if (cfg.autoLockdown) {
    lockdownNote = 'Auto-lockdown: 🧪 dry run - skipped';
  }

  await sendSecurityAlert(guild, {
    title: '🚨 RAID DETECTED',
    color: 0xE74C3C,
    description:
      `**${joins.length}** accounts joined within **${cfg.joinWindowMs / 1000}s**.\n` +
      `Raid mode is ON for **${cfg.raidModeMs / 60000} minute(s)** - everyone who joins gets banned until it ends.`,
    fields: [
      { name: 'Accounts', value: lines.join('\n').slice(0, 1000) },
      { name: 'Mode', value: config.securityDryRun ? '🧪 DRY RUN (no bans issued)' : '🔴 LIVE' },
      { name: 'Lockdown', value: lockdownNote },
    ],
  });

  // When raid mode ends, post a summary.
  setTimeout(async () => {
    raidMode.delete(guild.id);
    await sendSecurityAlert(guild, {
      title: '✅ Raid mode ended',
      color: 0x2ECC71,
      description:
        `Banned during raid mode: **${state.banned}**\n` +
        `Failed: **${state.failed}**\n` +
        (config.securityDryRun ? `Would have banned (dry run): **${state.wouldBan}**` : ''),
    });
  }, cfg.raidModeMs);

  return thisMemberBanned;
}

module.exports = { handleJoin, isRaidMode };
