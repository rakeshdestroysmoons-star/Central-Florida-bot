const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config');

function buildInfractionEmbed(record) {
  const revoked = Boolean(record.revoked);

  const embed = new EmbedBuilder()
    .setColor(revoked ? 0x99AAB5 : 0xF1A208)
    .setTitle(`${config.communityName} Staff Infraction${revoked ? ' (Revoked)' : ''}`)
    .addFields(
      { name: 'Staff Member(s):', value: `<@${record.targetId}>` },
      { name: 'Infraction:', value: record.infraction },
    );

  if (record.durationOrRank) {
    embed.addFields({ name: 'Duration / New Rank:', value: record.durationOrRank });
  }

  embed.addFields(
    { name: 'Reason:', value: record.reason },
    { name: 'Appealable:', value: record.appealable },
    { name: 'Notes:', value: record.notes || 'None' },
    { name: 'Time Infracted:', value: `<t:${record.timestamp}:F>` },
  );

  if (revoked) {
    embed.addFields({ name: 'Status:', value: `Revoked${record.revokeReason ? ` — ${record.revokeReason}` : ''}` });
  }

  if (config.infractionBannerUrl) {
    embed.setImage(config.infractionBannerUrl);
  }

  embed.setFooter({ text: `Signed, ${record.moderatorTag}`, iconURL: record.moderatorAvatar });

  return embed;
}

function buildInfractionButtons(revoked = false) {
  if (revoked) return [];

  return [new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('infraction_edit').setEmoji('⚙️').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('infraction_delete').setEmoji('🗑️').setStyle(ButtonStyle.Danger),
  )];
}

module.exports = { buildInfractionEmbed, buildInfractionButtons };
