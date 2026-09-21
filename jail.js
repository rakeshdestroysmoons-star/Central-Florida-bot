const { PermissionFlagsBits } = require('discord.js');
const { getOrCreateJailedRole } = require('../utils/jailedRole');
const { isJailed, saveJail } = require('../utils/jailStore');
const { logModAction } = require('../utils/modLog');
const { buildUsageEmbed, buildActionMessage } = require('../utils/actionEmbeds');

module.exports = {
  name: 'jail',
  permissions: PermissionFlagsBits.ManageRoles,

  async execute(message, args) {
    if (!message.guild || !message.member) return;

    const target = message.mentions.members.first()
      ?? (args[0] ? await message.guild.members.fetch(args[0]).catch(() => null) : null);

    if (!target) {
      return message.channel.send({
        embeds: [buildUsageEmbed(message.client, {
          name: 'jail',
          description: 'Jails the mentioned user',
          syntax: '-jail (member) (reason)',
          example: '-jail jonathan Being weird',
        })],
      });
    }

    if (target.id === message.author.id) {
      return message.channel.send("You can't jail yourself!");
    }
    if (target.id === message.client.user.id) {
      return message.channel.send("I can't jail myself!");
    }

    if (isJailed(message.guild.id, target.id)) {
      return message.channel.send(`${target.user.tag} is already jailed.`);
    }

    if (
      message.guild.ownerId !== message.author.id &&
      target.roles.highest.position >= message.member.roles.highest.position
    ) {
      return message.channel.send("You can't jail someone with a role equal to or higher than yours.");
    }

    const botHighest = message.guild.members.me.roles.highest;

    if (target.roles.highest.position >= botHighest.position) {
      return message.channel.send("I can't jail that member — their highest role is at or above my own highest role.");
    }

    const reason = args.slice(1).join(' ') || 'No reason provided';

    try {
      const jailedRole = await getOrCreateJailedRole(message.guild);

      const removableRoles = target.roles.cache.filter(role =>
        role.id !== message.guild.id &&
        !role.managed &&
        role.id !== jailedRole.id,
      );

      const keptRoles = target.roles.cache.filter(role => !removableRoles.has(role.id));
      const newRoleIds = [...keptRoles.keys(), jailedRole.id];

      await target.roles.set(newRoleIds, `Jailed by ${message.author.tag}: ${reason}`);

      saveJail(message.guild.id, target.id, [...removableRoles.keys()]);

      await message.channel.send(buildActionMessage({
        action: 'jail',
        title: 'Jailed',
        target: target.user,
        moderator: message.author,
        reason,
        extra: `${removableRoles.size} role(s) stashed for -unjail`,
      }));

      await logModAction(message.guild, {
        action: 'jail',
        target: target.user,
        moderator: message.author,
        reason,
        extra: `${removableRoles.size} role(s) stashed for -unjail`,
      });
    } catch (error) {
      console.error('Error executing jail command:', error);
      return message.channel.send('An error occurred while attempting to jail this member.');
    }
  },
};