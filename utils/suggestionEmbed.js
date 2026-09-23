const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const RESULT_COLORS = {
  accepted: 0x2ECC71,
  denied: 0xE74C3C,
};

function resultColor(result) {
  const lower = (result || '').toLowerCase();
  if (lower.includes('accept')) return RESULT_COLORS.accepted;
  if (lower.includes('den')) return RESULT_COLORS.denied;
  return 0x99AAB5;
}

function buildSuggestionEmbed(record) {
  const embed = new EmbedBuilder()
    .setColor(record.reviewed ? resultColor(record.result) : 0x5865F2)
    .setTitle(`🌐 ${record.title}`)
    .setDescription(record.suggestion || 'N/A')
    .addFields({ name: 'Submitted by:', value: record.submitterTag })
    .setFooter({ text: record.submitterTag, iconURL: record.submitterAvatar })
    .setTimestamp(record.timestamp);

  if (record.reviewed) {
    embed.addFields(
      { name: 'Reviewed by:', value: `<@${record.reviewerId}>` },
      { name: 'Suggestion Response:', value: record.response },
    );
  }

  return embed;
}

function buildSuggestionButtons(record) {
  if (record.reviewed) return [];

  const upCount = record.upvotes?.length ?? 0;
  const downCount = record.downvotes?.length ?? 0;

  return [new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('suggestion_up').setEmoji('👍').setLabel(`${upCount}`).setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('suggestion_down').setEmoji('👎').setLabel(`${downCount}`).setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('suggestion_review').setEmoji('✅').setStyle(ButtonStyle.Secondary),
  )];
}

module.exports = { buildSuggestionEmbed, buildSuggestionButtons };
