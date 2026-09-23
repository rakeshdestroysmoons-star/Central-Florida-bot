const ROLE_NAME = 'Jailed';

async function getOrCreateJailedRole(guild) {
  let role = guild.roles.cache.find(r => r.name === ROLE_NAME);
  if (role) return role;

  role = await guild.roles.create({
    name: ROLE_NAME,
    color: 0x2C2F33,
    permissions: [],
    reason: 'Auto-created by Florida Management for -jail',
  });

  const channels = await guild.channels.fetch();
  for (const channel of channels.values()) {
    if (!channel || !channel.permissionOverwrites) continue;
    await channel.permissionOverwrites.edit(role, {
      ViewChannel: false,
      SendMessages: false,
      Speak: false,
      Connect: false,
    }).catch(() => {});
  }

  return role;
}

module.exports = { getOrCreateJailedRole, ROLE_NAME };
