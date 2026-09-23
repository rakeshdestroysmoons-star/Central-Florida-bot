const { PermissionFlagsBits } = require('discord.js');
const { getOrCreateJailedRole } = require('../utils/jailedRole');
const { isJailed, getJail, clearJail } = require('../utils/jailStore');
const { logModAction } = require('../utils/modLog');
const { buildUsageEmbed, buildActionMessage } = require('../utils/actionEmbeds');

module.exports = {
  name: 'unjail',
  permissions: PermissionFlagsBits.ManageRoles,

  async execute(message, args) {
    // Prevent execution in DMs
    if (!message.guild || !message.member) return;

    const target = message.mentions.members.first()
      ?? (args[0] ? await message.guild.members.fetch(args[0]).catch(() => null) : null);

    if (!target) {
      return message.channel.send({
        embeds: [buildUsageEmbed(message.client, {
          name: 'unjail',
          description: 'Unjails the mentioned user',
          syntax: '-unjail (user) (reason)',
          example: '-unjail jonathan He cool bruh',
        })],
      });
    }

    if (!isJailed(message.guild.id, target.id)) {
      return message.channel.send(`${target.user.tag} isn't jailed.`);
    }

    const reason = args.slice(1).join(' ') || 'No reason provided';

    try {
      const jailedRole = await getOrCreateJailedRole(message.guild);
      const storedRoleIds = getJail(message.guild.id, target.id) ?? [];

      const currentRoleIds = target.roles.cache
        .filter(role => role.id !== jailedRole.id)
        .map(role => role.id);

      const botHighest = message.guild.members.me.roles.highest;

      // Filter out deleted roles AND roles higher than the bot's position to avoid API rejection
      const restoredRoleIds = [...new Set([...currentRoleIds, ...storedRoleIds])].filter(id => {
        const role = message.guild.roles.cache.get(id);
        return role && role.id !== message.guild.id && role.position < botHighest.position;
      });

      // Update Discord roles first
      await target.roles.set(restoredRoleIds, `Unjailed by ${message.author.tag}: ${reason}`);

      // Clear from database only AFTER Discord API call succeeds
      clearJail(message.guild.id, target.id);

      await message.channel.send(buildActionMessage({
        action: 'unjail',
        title: 'Unjailed',
        target: target.user,
        moderator: message.author,
        reason,
        extra: `${storedRoleIds.length} role(s) restored`,
      }));

      await logModAction(message.guild, {
        action: 'unjail',
        target: target.user,
        moderator: message.author,
        reason,
        extra: `${storedRoleIds.length} role(s) restored`,
      });
    } catch (error) {
      console.error('Error executing unjail command:', error);
      return message.channel.send('An error occurred while trying to unjail this member.');
    }
  },
};