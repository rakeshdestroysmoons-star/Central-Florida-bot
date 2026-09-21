const { PermissionFlagsBits } = require('discord.js');
const { parseDuration, formatDuration, MAX_TIMEOUT_MS } = require('../utils/parseDuration');
const { logModAction } = require('../utils/modLog');
const { buildUsageEmbed, buildActionMessage } = require('../utils/actionEmbeds');

module.exports = {
  name: 'timeout',
  aliases: ['to'],
  permissions: PermissionFlagsBits.ModerateMembers,

  async execute(message, args) {
    // Prevent DM execution
    if (!message.guild || !message.member) return;

    const target = message.mentions.members.first()
      ?? (args[0] ? await message.guild.members.fetch(args[0]).catch(() => null) : null);

    if (!target) {
      return message.channel.send({
        embeds: [buildUsageEmbed(message.client, {
          name: 'timeout',
          description: "Mutes the provided member using Discord's timeout feature",
          syntax: '-timeout (member) (duration) [reason]',
          example: '-timeout jonathan 1m bad boy',
        })],
      });
    }

    const durationArg = args[1];
    const ms = parseDuration(durationArg);

    if (!ms) {
      return message.channel.send('Give a valid duration, e.g. `10m`, `2h`, `1d`, `1w`.');
    }

    if (ms > MAX_TIMEOUT_MS) {
      return message.channel.send('Timeouts can be at most 28 days.');
    }

    // Bot hierarchy check
    if (!target.moderatable) {
      return message.reply("I can't time out that member — check role hierarchy/permissions.");
    }

    // Moderator hierarchy check
    if (
      message.guild.ownerId !== message.author.id &&
      target.roles.highest.position >= message.member.roles.highest.position
    ) {
      return message.reply("You can't time out a member with a role equal to or higher than yours.");
    }

    const reason = args.slice(2).join(' ') || 'No reason provided';

    try {
      await target.timeout(ms, reason);

      await message.channel.send(buildActionMessage({
        action: 'timeout',
        title: 'Timed Out',
        target: target.user,
        moderator: message.author,
        reason,
        extra: `Duration: ${formatDuration(ms)}`,
      }));

      await logModAction(message.guild, {
        action: 'timeout',
        target: target.user,
        moderator: message.author,
        reason,
        extra: `Duration: ${formatDuration(ms)}`,
      });
    } catch (error) {
      console.error('Error issuing timeout:', error);
      return message.reply('An error occurred while trying to time out that member.');
    }
  },
};