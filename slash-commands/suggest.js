const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const { saveSuggestion } = require('../utils/suggestionStore');
const { buildSuggestionEmbed, buildSuggestionButtons } = require('../utils/suggestionEmbed');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('suggest')
    .setDescription('Submit a community suggestion')
    .addStringOption(option =>
      option.setName('title').setDescription('Short title for your suggestion').setRequired(true))
    .addStringOption(option =>
      option.setName('suggestion').setDescription('Your suggestion (leave blank for N/A)').setRequired(false)),

  async execute(interaction) {
    if (config.suggestionBlacklistRoleId && interaction.member.roles.cache.has(config.suggestionBlacklistRoleId)) {
      return interaction.reply({ content: "You're not able to submit suggestions right now.", flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const title = interaction.options.getString('title');
    const suggestionText = interaction.options.getString('suggestion');

    const targetChannelId = config.suggestionsChannelId;
    const channel = targetChannelId
      ? (interaction.guild.channels.cache.get(targetChannelId) ?? await interaction.guild.channels.fetch(targetChannelId).catch(() => null))
      : interaction.channel;

    if (!channel) {
      return interaction.editReply("Couldn't find the suggestions channel — check SUGGESTIONS_CHANNEL_ID.");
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
