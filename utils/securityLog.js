const { EmbedBuilder } = require('discord.js');
const config = require('../config');

// Sends a security alert to the security log channel AND the normal mod log channel.
async function sendSecurityAlert(guild, { title, color = 0xE74C3C, description, fields = [] }) {
  const ids = [...new Set([config.securityLogChannelId, config.logChannelId].filter(Boolean))];

  if (!ids.length) {
    console.warn(`[security] No SECURITY_LOG_CHANNEL_ID or LOG_CHANNEL_ID set - alert only in console: ${title}`);
    return;
  }

  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setTimestamp();

  if (description) embed.setDescription(String(description).slice(0, 4000));
  if (fields.length) {
    embed.addFields(
      fields.slice(0, 25).map(f => ({
        name: f.name,
        value: String(f.value).slice(0, 1024) || '—',
        inline: f.inline ?? false,
      })),
    );
  }

  for (const id of ids) {
    const channel = guild.channels.cache.get(id)
      ?? await guild.channels.fetch(id).catch(() => null);
    if (!channel) continue;
    await channel.send({ embeds: [embed] }).catch(err => {
      console.error(`[security] Failed to send alert to ${id}:`, err.message);
    });
  }
}

module.exports = { sendSecurityAlert };
