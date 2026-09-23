const { PermissionFlagsBits } = require('discord.js');
const { logModAction } = require('../utils/modLog');
const { buildUsageEmbed, buildActionMessage } = require('../utils/actionEmbeds');

module.exports = {
  name: 'mute',
  permissions: PermissionFlagsBits.MuteMembers,

  async execute(message, args) {
    // Prevent execution in Direct Messages
    if (!message.guild || !message.member) return;

    const target = message.mentions.members.first()
      ?? (args[0] ? await message.guild.members.fetch(args[0]).catch(() => null) : null);

    if (!target) {
      return message.channel.send({
        embeds: [buildUsageEmbed(message.client, {
          name: 'mute',
          description: 'Server-mutes a member currently in a voice channel (run again to unmute)',
          syntax: '-mute (member) (reason)',
          example: '-mute jonathan Being too loud',
        })],
      });
    }

    if (!target.voice.channel) {
      return message.channel.send(`${target.user.tag} isn't in a voice channel right now.`);
    }

    // Verify Bot's Voice Mute Permission
    const botMember = message.guild.members.me;
    if (!botMember.permissions.has(PermissionFlagsBits.MuteMembers)) {
      return message.channel.send("I don't have permission to server mute members.");
    }

    // Check Moderator Role Hierarchy
    if (
      message.guild.ownerId !== message.author.id &&
      target.roles.highest.position >= message.member.roles.highest.position
    ) {
      return message.channel.send("You can't mute someone with a role equal to or higher than yours.");
    }

    const reason = args.slice(1).join(' ') || 'No reason provided';

    try {
      if (target.voice.serverMute) {
        await target.voice.setMute(false, reason);

        await message.channel.send(buildActionMessage({
          action: 'unmute',
          title: 'Unmuted',
          target: target.user,
          moderator: message.author,
          reason,
        }));

        await logModAction(message.guild, {
          action: 'unmute',
          target: target.user,
          moderator: message.author,
          reason,
        });
        return;
      }

      await target.voice.setMute(true, reason);

      await message.channel.send(buildActionMessage({
        action: 'mute',
        title: 'Muted',
        target: target.user,
        moderator: message.author,
        reason,
      }));

      await logModAction(message.guild, {
        action: 'mute',
        target: target.user,
        moderator: message.author,
        reason,
      });
    } catch (error) {
      console.error('Error executing mute/unmute:', error);
      return message.channel.send('An error occurred while attempting to change the member voice state.');
    }
  },
};