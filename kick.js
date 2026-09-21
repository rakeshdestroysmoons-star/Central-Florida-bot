const { PermissionFlagsBits } = require('discord.js');
const { logModAction } = require('../utils/modLog');
const { buildUsageEmbed, buildActionMessage } = require('../utils/actionEmbeds');

module.exports = {
  name: 'kick',
  permissions: PermissionFlagsBits.KickMembers,

  async execute(message, args) {
    // Prevent DM usage
    if (!message.guild || !message.member) return;

    const target = message.mentions.members.first()
      ?? (args[0] ? await message.guild.members.fetch(args[0]).catch(() => null) : null);

    if (!target) {
      return message.channel.send({
        embeds: [buildUsageEmbed(message.client, {
          name: 'kick',
          description: 'Kicks the mentioned user',
          syntax: '-kick (user) (reason)',
          example: '-kick jonathan Being annoying',
        })],
      });
    }

    // Self and bot checks
    if (target.id === message.author.id) {
      return message.channel.send("You can't kick yourself!");
    }
    if (target.id === message.client.user.id) {
      return message.channel.send("I can't kick myself!");
    }

    // Bot permission check
    if (!target.kickable) {
      return message.channel.send("I can't kick that member! (My role might be lower than theirs)");
    }

    // Moderator hierarchy check
    if (message.member.roles.highest.position <= target.roles.highest.position && message.guild.ownerId !== message.author.id) {
      return message.channel.send("You can't kick someone with a role equal to or higher than yours.");
    }

    const reason = args.slice(1).join(' ') || 'No reason provided';

    try {
      await target.kick(reason);

      await message.channel.send(buildActionMessage({
        action: 'kick',
        title: 'Kicked',
        target: target.user,
        moderator: message.author,
        reason,
      }));

      await logModAction(message.guild, {
        action: 'kick',
        target: target.user,
        moderator: message.author,
        reason,
      });
    } catch (error) {
      console.error('Error executing kick command:', error);
      return message.channel.send('An error occurred while attempting to kick this member.');
    }
  },
};