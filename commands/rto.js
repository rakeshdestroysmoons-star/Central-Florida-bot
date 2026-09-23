const { PermissionFlagsBits } = require('discord.js');
const { logModAction } = require('../utils/modLog');
const { buildUsageEmbed, buildActionMessage } = require('../utils/actionEmbeds');

module.exports = {
  name: 'rto',
  aliases: ['unto', 'removetimeout'],
  permissions: PermissionFlagsBits.ModerateMembers,

  async execute(message, args) {
    const target = message.mentions.members.first()
      ?? (args[0] ? await message.guild.members.fetch(args[0]).catch(() => null) : null);

    if (!target) {
      return message.channel.send({
        embeds: [buildUsageEmbed(message.client, {
          name: 'rto',
          description: 'Removes a timeout for a member',
          syntax: '-rto (member) (reason)',
          example: '-rto Yoriichi ur good bruh',
        })],
      });
    }

    if (!target.communicationDisabledUntilTimestamp || target.communicationDisabledUntilTimestamp < Date.now()) {
      return message.channel.send(`${target.user.tag} isn't currently timed out.`);
    }

    if (!target.moderatable) {
      return message.channel.send("I can't remove that member's timeout.");
    }

    const reason = args.slice(1).join(' ') || 'No reason provided';

    try {
      await target.timeout(null, reason);

      await message.channel.send(buildActionMessage({
        action: 'unto',
        title: 'Timeout Removed',
        target: target.user,
        moderator: message.author,
        reason,
      }));

      await logModAction(message.guild, {
        action: 'unto',
        target: target.user,
        moderator: message.author,
        reason,
      });
    } catch (error) {
      console.error('Failed to remove timeout:', error);
      return message.channel.send('An error occurred while trying to remove the timeout.');
    }
  },
};