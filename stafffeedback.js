const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const { addFeedback, getFeedbackList } = require('../utils/feedbackStore');

function stars(count) {
  const whole = Math.max(0, Math.min(5, Math.round(count)));
  return '⭐'.repeat(whole) + '☆'.repeat(5 - whole);
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('stafffeedback')
    .setDescription('Submit feedback for a staff member')
    .addUserOption(option =>
      option.setName('staff_member').setDescription('The staff member this feedback is about').setRequired(true))
    .addIntegerOption(option =>
      option.setName('rating').setDescription('Rating out of 5').setRequired(true).setMinValue(1).setMaxValue(5))
    .addStringOption(option =>
      option.setName('feedback').setDescription('Your feedback').setRequired(true)),

  async execute(interaction) {
    const staffMember = interaction.options.getUser('staff_member');
    const rating = interaction.options.getInteger('rating');
    const feedbackText = interaction.options.getString('feedback');

    if (config.feedbackBlacklistRoleId) {
      const staffGuildMember = await interaction.guild.members.fetch(staffMember.id).catch(() => null);
      if (staffGuildMember?.roles.cache.has(config.feedbackBlacklistRoleId)) {
        return interaction.reply({ content: "This staff member isn't accepting feedback right now.", flags: MessageFlags.Ephemeral });
      }
    }

    const targetChannelId = config.staffFeedbackChannelId;
    const channel = targetChannelId
      ? (interaction.guild.channels.cache.get(targetChannelId) ?? await interaction.guild.channels.fetch(targetChannelId).catch(() => null))
      : interaction.channel;

    if (!channel) {
      return interaction.reply({ content: "Couldn't find the staff feedback channel — check STAFF_FEEDBACK_CHANNEL_ID.", flags: MessageFlags.Ephemeral });
    }

    const existing = getFeedbackList(staffMember.id);
    const projectedRatings = [...existing.map(e => e.rating), rating];
    const projectedAvg = projectedRatings.reduce((a, b) => a + b, 0) / projectedRatings.length;
    const projectedCount = projectedRatings.length;

    const embed = new EmbedBuilder()
      .setColor(0xF1A208)
      .setTitle('⭐ Staff Feedback')
      .setDescription(`Feedback for **${staffMember.username}**`)
      .setThumbnail(staffMember.displayAvatarURL())
      .addFields(
        { name: 'Rating', value: `${stars(rating)} (${rating}/5)`, inline: true },
        { name: 'Submitted By', value: interaction.user.username, inline: true },
        { name: 'Feedback', value: feedbackText },
        { name: 'Average Rating', value: `${stars(projectedAvg)} (${projectedAvg.toFixed(1)}/5)\nBased on ${projectedCount} review${projectedCount === 1 ? '' : 's'}` },
      )
      .setTimestamp();

    const sentMessage = await channel.send({ content: `<@${staffMember.id}>`, embeds: [embed] });

    addFeedback(staffMember.id, {
      messageId: sentMessage.id,
      rating,
      feedback: feedbackText,
      submittedByTag: interaction.user.username,
      submittedByAvatar: interaction.user.displayAvatarURL(),
      timestamp: Date.now(),
    });

    if (channel.id === interaction.channel.id) {
      await interaction.reply({ content: 'Feedback posted.', flags: MessageFlags.Ephemeral });
    } else {
      await interaction.reply({ content: 'Feedback logged.', flags: MessageFlags.Ephemeral });
    }
  },
};
