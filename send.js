const { PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { buildUsageEmbed } = require('../utils/actionEmbeds');

function levenshtein(a, b) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const matrix = Array.from({ length: rows }, (_, i) => [i, ...Array(cols - 1).fill(0)]);
  for (let j = 0; j < cols; j++) matrix[0][j] = j;

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
    }
  }
  return matrix[rows - 1][cols - 1];
}

function findRole(guild, query) {
  const lower = query.toLowerCase();

  // Filter out @everyone role right away
  const roles = guild.roles.cache.filter(r => r.id !== guild.id);

  const exact = roles.find(r => r.name.toLowerCase() === lower);
  if (exact) return exact;

  const substringMatches = roles.filter(r => r.name.toLowerCase().includes(lower));
  if (substringMatches.size > 0) {
    return [...substringMatches.values()].sort((a, b) => a.name.length - b.name.length)[0];
  }

  let best = null;
  let bestDistance = Infinity;

  for (const role of roles.values()) {
    const candidates = [role.name.toLowerCase(), ...role.name.toLowerCase().split(/\s+/)];
    for (const candidate of candidates) {
      const distance = levenshtein(lower, candidate);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = role;
      }
    }
  }

  if (best && bestDistance <= Math.max(2, Math.ceil(lower.length / 2))) {
    return best;
  }

  return null;
}

module.exports = {
  name: 'role',
  permissions: PermissionFlagsBits.ManageRoles,

  async execute(message, args) {
    if (!message.guild || !message.member) return;

    const target = message.mentions.members.first()
      ?? (args[0] ? await message.guild.members.fetch(args[0]).catch(() => null) : null);

    const roleQuery = args.slice(1).join(' ');

    if (!target || !roleQuery) {
      return message.channel.send({
        embeds: [buildUsageEmbed(message.client, {
          name: 'role',
          description: 'Adds or removes a role from a member',
          syntax: '-role (member) (role name)',
          example: '-role jonathan VIP',
        })],
      });
    }

    const role = findRole(message.guild, roleQuery);

    if (!role) {
      return message.reply(`Couldn't find a role matching "${roleQuery}".`);
    }

    // Bot Hierarchy Check
    const botHighest = message.guild.members.me.roles.highest;
    if (role.position >= botHighest.position) {
      return message.reply("I can't manage that role — it's positioned at or above my own highest role.");
    }

    // Moderator Hierarchy Check
    if (
      message.guild.ownerId !== message.author.id &&
      role.position >= message.member.roles.highest.position
    ) {
      return message.reply("You can't manage a role that is positioned at or above your own highest role.");
    }

    // Managed Role Check
    if (role.managed) {
      return message.reply("I can't assign or remove managed integration roles.");
    }

    try {
      const hasRole = target.roles.cache.has(role.id);
      const embed = new EmbedBuilder().setColor(0x5865F2);

      if (hasRole) {
        await target.roles.remove(role, `Role toggled off by ${message.author.tag}`);
        embed.setDescription(`➖ ${message.author}: Removed ${role} from ${target}`);
      } else {
        await target.roles.add(role, `Role toggled on by ${message.author.tag}`);
        embed.setDescription(`➕ ${message.author}: Added ${role} to ${target}`);
      }

      await message.channel.send({ embeds: [embed] });
    } catch (error) {
      console.error('Error toggling role:', error);
      return message.reply('An error occurred while updating roles for that member.');
    }
  },
};