const { EmbedBuilder } = require('discord.js');
const config = require('../config');
const COLORS = require('./actionColors');

async function logModAction(guild, { action, target, moderator, reason, extra }) {
  if (!config.logChannelId) return;

  const channel = guild.channels.cache.get(config.logChannelId)
    ?? await guild.channels.fetch(config.logChannelId).catch(() => null);
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setTitle(`Action: ${action.toUpperCase()}`)
    .setColor(COLORS[action.toLowerCase()] ?? COLORS.default)
    .addFields(
      { name: 'User', value: `${target.tag} (${target.id})`, inline: true },
      { name: 'Moderator', value: `${moderator.tag} (${moderator.id})`, inline: true },
      { name: 'Reason', value: reason || 'No reason provided', inline: false },
    )
    .setTimestamp();

  if (extra) embed.addFields({ name: 'Details', value: extra, inline: false });

  await channel.send({ embeds: [embed] }).catch(() => {});
}

module.exports = { logModAction };
