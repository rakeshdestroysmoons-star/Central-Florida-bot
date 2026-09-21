const { PermissionFlagsBits } = require('discord.js');
const { logModAction } = require('../utils/modLog');
const { buildUsageEmbed, buildActionMessage } = require('../utils/actionEmbeds');

module.exports = {
  name: 'softban',
  permissions: PermissionFlagsBits.BanMembers,

  async execute(message, args) {
    if (!message.guild || !message.member) return;

    const target = message.mentions.members.first()
      ?? (args[0] ? await message.guild.members.fetch(args[0]).catch(() => null) : null);

    if (!target) {
      return message.channel.send({
        embeds: [buildUsageEmbed(message.client, {
          name: 'softban',
          description: 'Softbans the mentioned user and deletes 1 day of messages',
          syntax: '-softban (user) [reason]',
          example: '-softban yoriichi Clear messages',
        })],
      });
    }

    if (!target.bannable) {
      return message.channel.send("I can't softban that member.");
    }

    if (
      message.guild.ownerId !== message.author.id &&
      target.roles.highest.position >= message.member.roles.highest.position
    ) {
      return message.channel.send("You cannot softban a member with a role equal to or higher than yours.");
    }

    const reason = args.slice(1).join(' ') || 'No reason provided';
    const userId = target.id;
    const userObj = target.user;

    try {
      const ONE_DAY_SECONDS = 24 * 60 * 60;

      await message.guild.members.ban(userId, {
        reason: `Softban: ${reason}`,
        deleteMessageSeconds: ONE_DAY_SECONDS,
      });

      await message.guild.members.unban(userId, `Softban auto-unban: ${reason}`);

      await message.channel.send(buildActionMessage({
        action: 'softban',
        title: 'Softbanned',
        target: userObj,
        moderator: message.author,
        reason,
      }));

      await logModAction(message.guild, {
        action: 'softban',
        target: userObj,
        moderator: message.author,
        reason,
      });
    } catch (error) {
      console.error('Error executing softban:', error);
      return message.channel.send('An error occurred while executing the softban.');
    }
  },
};