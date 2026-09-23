const { PermissionFlagsBits } = require('discord.js');
const { logModAction } = require('../utils/modLog');
const { buildUsageEmbed, buildActionMessage } = require('../utils/actionEmbeds');

module.exports = {
  name: 'ban',
  permissions: PermissionFlagsBits.BanMembers,

  async execute(message, args) {
    // Prevent execution in Direct Messages
    if (!message.guild || !message.member) return;

    const target = message.mentions.members.first()
      ?? (args[0] ? await message.guild.members.fetch(args[0]).catch(() => null) : null);

    if (!target) {
      return message.channel.send({
        embeds: [buildUsageEmbed(message.client, {
          name: 'ban',
          description: 'Bans the mentioned user',
          syntax: '-ban (user) (reason)',
          example: '-ban Yoriichi spamming links',
        })],
      });
    }

    // Prevent banning self or the bot
    if (target.id === message.author.id) {
      return message.channel.send("You can't ban yourself!");
    }
    if (target.id === message.client.user.id) {
      return message.channel.send("I can't ban myself!");
    }

    // Check Bot Hierarchy
    if (!target.bannable) {
      return message.channel.send("I can't ban that member! (My role might be lower than theirs)");
    }

    // Check Moderator Hierarchy (User can't ban someone with a higher/equal role)
    if (message.member.roles.highest.position <= target.roles.highest.position && message.guild.ownerId !== message.author.id) {
      return message.channel.send("You can't ban someone with a role equal to or higher than yours!");
    }

    const reason = args.slice(1).join(' ') || 'No reason provided';

    try {
      await message.guild.members.ban(target.id, { reason });

      await message.channel.send(buildActionMessage({
        action: 'ban',
        title: 'Banned',
        target: target.user,
        moderator: message.author,
        reason,
      }));

      await logModAction(message.guild, {
        action: 'ban',
        target: target.user,
        moderator: message.author,
        reason,
      });
    } catch (error) {
      console.error('Error executing ban command:', error);
      return message.channel.send('An error occurred while attempting to ban this member.');
    }
  },
};