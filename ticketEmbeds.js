const {
  EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle,
  StringSelectMenuBuilder,
} = require('discord.js');
const config = require('../config');

const REASON_FORMATS = {
  staff_report: {
    label: 'Staff Member Report',
    emoji: '🛡️',
    color: 0x3498DB,
    template: '**Staff Member\'s Roblox Username:**\n**Your Roblox Username:**\n**Reason:**\n**Evidence:**',
  },
  mod_appeal: {
    label: 'Moderation Appeal',
    emoji: '⚖️',
    color: 0x3498DB,
    template: '**Roblox Username:**\n**Moderation Type:** (Warn/Kick/Ban/Etc)\n**Appeal:** (2+ Sentences)\n**Evidence (If Required):**',
  },
  infraction_appeal: {
    label: 'Infraction Appeal',
    emoji: '📋',
    color: 0x3498DB,
    template: '**Infraction message link:**\n**Roblox Username:**\n**Reason Why It Should be appealed:** (2+ Sentences)',
  },
  member_report: {
    label: 'Member Report',
    emoji: '🚨',
    color: 0x3498DB,
    template: '**Member\'s Roblox Username:**\n**Reason:**\n**Evidence:**',
  },
  other: {
    label: 'Other',
    emoji: '❓',
    color: 0xE74C3C,
    template: '**Your Roblox/Discord Username:**\n**Inquiry:**',
  },
};

function buildIntroMessage() {
  const content =
    'Please refer to the embed and dropdown below to find the applicable format. ' +
    'Filling out the appropriate format found below will allow our team to provide you with adequate ' +
    'support quicker, we appreciate your cooperation.\n\n' +
    `Please be patient and wait for an HR Team member to assist you. Thank you for reaching out through ${config.communityName}'s ticket system today.`;

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket_close').setLabel('Close').setEmoji('🔒').setStyle(ButtonStyle.Danger),
  );

  return { content, components: [row] };
}

function buildTicketNumberMessage(ticketNumber) {
  const embed = new EmbedBuilder()
    .setColor(0xF1A208)
    .setTitle(`🎫 Ticket #${ticketNumber}`)
    .setDescription(
      "Thank you for reaching out! Please select the reason for your ticket from the dropdown menu below so our team can assist you as quickly as possible.",
    )
    .setFooter({ text: `${config.communityName} • Ticket System` });

  const select = new StringSelectMenuBuilder()
    .setCustomId('ticket_reason_select')
    .setPlaceholder('Select a reason for your ticket...')
    .addOptions(
      Object.entries(REASON_FORMATS).map(([value, info]) => ({
        label: info.label,
        value,
        emoji: info.emoji,
      })),
    );

  const row = new ActionRowBuilder().addComponents(select);

  return { embeds: [embed], components: [row] };
}

function buildReasonResponseEmbed(reasonKey) {
  const info = REASON_FORMATS[reasonKey];
  if (!info) return null;

  const embed = new EmbedBuilder()
    .setColor(info.color)
    .setTitle(`${info.emoji} ${info.label}`)
    .setDescription(
      "Please copy the format below and fill it out so our staff team can assist you effectively. " +
      "Providing detailed and accurate information helps us resolve your ticket faster!\n\n" +
      `\`\`\`\n${info.template}\n\`\`\``,
    );

  return embed;
}

module.exports = { buildIntroMessage, buildTicketNumberMessage, buildReasonResponseEmbed, REASON_FORMATS };
