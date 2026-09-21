const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const { saveSuggestion } = require('../utils/suggestionStore');
const { buildSuggestionEmbed, buildSuggestionButtons } = require('../utils/suggestionEmbed');
const { hasRankOrHigher } = require('../utils/rankCheck');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('staffsuggestion')
    .setDescription('Submit a staff-only suggestion')
    .addStringOption(option =>
      option.setName('title').setDescription('Short title for your suggestion').setRequired(true))
    .addStringOption(option =>
      option.setName('suggestion').setDescription('Your suggestion (leave blank for N/A)').setRequired(false)),

  async execute(interaction) {
    if (!hasRankOrHigher(interaction.member, config.juniorModRoleId)) {
      return interaction.reply({ content: 'You need to be Staff Team or higher to use this.', flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const title = interaction.options.getString('title');
    const suggestionText = interaction.options.getString('suggestion');

    const targetChannelId = config.staffSuggestionsChannelId;
    const channel = targetChannelId
      ? (interaction.guild.channels.cache.get(targetChannelId) ?? await interaction.guild.channels.fetch(targetChannelId).catch(() => null))
      : interaction.channel;

    if (!channel) {
      return interaction.editReply("Couldn't find the staff suggestions channel — check STAFF_SUGGESTIONS_CHANNEL_ID.");
    }

    const record = {
      title,
      suggestion: suggestionText || '',
      submitterId: interaction.user.id,
      submitterTag: interaction.user.username,
      submitterAvatar: interaction.user.displayAvatarURL(),
      upvotes: [],
      downvotes: [],
      reviewed: false,
      timestamp: Date.now(),
    };

    const sentMessage = await channel.send({
      embeds: [buildSuggestionEmbed(record)],
      components: buildSuggestionButtons(record),
    });

    saveSuggestion(sentMessage.id, record);

    await sentMessage.startThread({ name: title.slice(0, 100), autoArchiveDuration: 1440 }).catch(() => {});

    if (channel.id === interaction.channel.id) {
      await interaction.editReply('Suggestion posted.');
    } else {
      await interaction.editReply('Suggestion submitted.');
    }
  },
};
