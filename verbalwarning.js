const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const { hasRankOrHigher } = require('../utils/rankCheck');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('verbalwarning')
    .setDescription('Log a verbal warning')
    .addUserOption(option =>
      option.setName('staff_member').setDescription('Their username').setRequired(true))
    .addStringOption(option =>
      option.setName('rank').setDescription('Their rank').setRequired(true))
    .addStringOption(option =>
      option.setName('infraction').setDescription('Infraction').setRequired(true))
    .addStringOption(option =>
      option.setName('notes').setDescription('Notes').setRequired(false)),

  async execute(interaction) {
    if (!hasRankOrHigher(interaction.member, config.highRankRoleId)) {
      return interaction.reply({ content: 'You need to be High Rank/Internal Affairs or higher to use this.', flags: MessageFlags.Ephemeral });
    }

    const staffMember = interaction.options.getUser('staff_member');
    const rank = interaction.options.getString('rank');
    const infraction = interaction.options.getString('infraction');
    const notes = interaction.options.getString('notes');

    const embed = new EmbedBuilder()
      .setColor(0xE67E22)
      .setTitle('Verbal Warning')
      .setDescription(
        `**Their Username:** ${staffMember}\n` +
        `**Their Rank:** ${rank}\n` +
        `**Infraction:** ${infraction}\n` +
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
      await interaction.reply({ content: 'Verbal warning posted.', flags: MessageFlags.Ephemeral });
    } else {
      await interaction.reply({ content: 'Verbal warning logged.', flags: MessageFlags.Ephemeral });
    }
  },
};
