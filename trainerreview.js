const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const { hasRankOrHigher } = require('../utils/rankCheck');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('trainerreview')
    .setDescription('Submit a trainer review')
    .addUserOption(option =>
      option.setName('staff_member').setDescription('Their username').setRequired(true))
    .addStringOption(option =>
      option.setName('rank').setDescription('Their rank').setRequired(true))
    .addStringOption(option =>
      option.setName('review').setDescription('Review').setRequired(true))
    .addIntegerOption(option =>
      option.setName('overall_score').setDescription('Overall score (1-10)').setRequired(true).setMinValue(1).setMaxValue(10))
    .addStringOption(option =>
      option.setName('fit_to_stay_as_trainer').setDescription('Fit to stay as a trainer?').setRequired(true)
        .addChoices({ name: 'Yes', value: 'Yes' }, { name: 'No', value: 'No' }))
    .addStringOption(option =>
      option.setName('notes').setDescription('Notes').setRequired(false)),

  async execute(interaction) {
    if (!hasRankOrHigher(interaction.member, config.highRankRoleId)) {
      return interaction.reply({ content: 'You need to be High Rank/Internal Affairs or higher to use this.', flags: MessageFlags.Ephemeral });
    }

    const staffMember = interaction.options.getUser('staff_member');
    const rank = interaction.options.getString('rank');
    const review = interaction.options.getString('review');
    const overallScore = interaction.options.getInteger('overall_score');
    const fitToStay = interaction.options.getString('fit_to_stay_as_trainer');
    const notes = interaction.options.getString('notes');

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('Trainer Review')
      .setDescription(
        `**Their Username:** ${staffMember}\n` +
        `**Their Rank:** ${rank}\n` +
        `**Review:** ${review}\n` +
        `**Overall Score (1-10):** ${overallScore}\n` +
        `**Fit to stay as a trainer?:** ${fitToStay}\n` +
        `**Notes:** ${notes || 'None'}`,
      )
      .setThumbnail(staffMember.displayAvatarURL())
      .setFooter({ text: `Signed, ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
      .setTimestamp();

    const targetChannelId = config.staffReviewChannelId;
    const channel = targetChannelId
      ? (interaction.guild.channels.cache.get(targetChannelId) ?? await interaction.guild.channels.fetch(targetChannelId).catch(() => null))
      : interaction.channel;

    if (!channel) {
      return interaction.reply({ content: "Couldn't find the staff review channel — check STAFF_REVIEW_CHANNEL_ID.", flags: MessageFlags.Ephemeral });
    }

    await channel.send({ embeds: [embed] });

    if (channel.id === interaction.channel.id) {
      await interaction.reply({ content: 'Review posted.', flags: MessageFlags.Ephemeral });
    } else {
      await interaction.reply({ content: 'Review logged.', flags: MessageFlags.Ephemeral });
    }
  },
};
