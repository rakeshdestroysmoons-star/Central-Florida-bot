const { EmbedBuilder } = require('discord.js');
const config = require('../config');

const COLORS = {
  Issued: 0x5865F2,
  Updated: 0xF1C40F,
  Revoked: 0xE74C3C,
};

async function logInfractionAudit(guild, { type, record, actionByUser, originalMessage, reasonOverride }) {
  if (!config.infractionLogsAuditChannelId) return;

  const channel = guild.channels.cache.get(config.infractionLogsAuditChannelId)
    ?? await guild.channels.fetch(config.infractionLogsAuditChannelId).catch(() => null);
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setColor(COLORS[type] ?? 0x2B2D31)
    .setTitle(`Infraction ${type}`)
    .addFields(
      { name: 'Staff Member(s)', value: `<@${record.targetId}>` },
      { name: 'Infraction Type', value: record.infraction },
      { name: 'Action By', value: `<@${actionByUser.id}>` },
      { name: 'Reason', value: reasonOverride || record.reason || 'No reason provided' },
      { name: 'Appealable', value: record.appealable },
      { name: 'Notes', value: record.notes || 'None' },
    )
    .setTimestamp();

  if (originalMessage) {
    embed.addFields({ name: 'Original Infraction', value: `[Click here to view](${originalMessage.url})` });
  }

  const member = await guild.members.fetch(record.targetId).catch(() => null);
  if (member) embed.setThumbnail(member.displayAvatarURL());

  await channel.send({ embeds: [embed] }).catch(() => {});
}

module.exports = { logInfractionAudit };
