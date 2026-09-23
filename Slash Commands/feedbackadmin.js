const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const { findEntryByMessageId, removeFeedbackByMessageId } = require('../utils/feedbackStore');
const { hasRankOrHigher } = require('../utils/rankCheck');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('feedbackadmin')
    .setDescription("Delete a staff feedback entry and remove it from the user's average")
    .addStringOption(option =>
      option.setName('message_id').setDescription('Message ID of the feedback entry to delete').setRequired(true)),

  async execute(interaction) {
    if (!hasRankOrHigher(interaction.member, config.highRankRoleId)) {
      return interaction.reply({ content: 'You need to be High Rank/Internal Affairs or higher to use this.', flags: MessageFlags.Ephemeral });
    }

    const messageId = interaction.options.getString('message_id');
    const found = findEntryByMessageId(messageId);

    if (!found) {
      return interaction.reply({ content: "Couldn't find a feedback entry with that message ID.", flags: MessageFlags.Ephemeral });
    }

    removeFeedbackByMessageId(found.targetId, messageId);

    if (config.staffFeedbackChannelId) {
      const channel = interaction.guild.channels.cache.get(config.staffFeedbackChannelId)
        ?? await interaction.guild.channels.fetch(config.staffFeedbackChannelId).catch(() => null);
      if (channel) {
        const msg = await channel.messages.fetch(messageId).catch(() => null);
        if (msg) await msg.delete().catch(() => {});
      }
    }

    await interaction.reply({ content: 'Feedback entry deleted and removed from their average.', flags: MessageFlags.Ephemeral });
  },
};
