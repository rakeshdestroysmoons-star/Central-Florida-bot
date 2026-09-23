const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require('discord.js');
const config = require('../config');
const { createPoll } = require('../utils/sessionPolls');
const { hasRankOrHigher } = require('../utils/rankCheck');
const sessionLog = require('../utils/sessionLog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ssp')
    .setDescription('Start a session start-up vote')
    .addIntegerOption(option =>
      option.setName('votes').setDescription('Number of votes required to start the session').setRequired(true).setMinValue(1))
    .addStringOption(option =>
      option.setName('autostart').setDescription('Automatically post session startup once the vote threshold is hit').setRequired(true)
        .addChoices({ name: 'Yes', value: 'yes' }, { name: 'No', value: 'no' })),

  async execute(interaction) {
    if (!hasRankOrHigher(interaction.member, config.highRankRoleId)) {
      return interaction.reply({ content: 'You need to be High Rank/Internal Affairs or higher to use this.', flags: MessageFlags.Ephemeral });
    }

    const votesNeeded = interaction.options.getInteger('votes');
    const autostart = interaction.options.getString('autostart') === 'yes';

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('Session Start Up Poll')
      .setDescription(
        `This ${config.communityName} Session Poll requires **${votesNeeded}** votes to start the session.\n\n` +
        `If you'd like to Roleplay in our server today, vote for a session as once **${votesNeeded}** votes are reached the session will begin. ` +
        `If you vote using the button attached to this message you will be notified upon session start. Vote up ${config.communityName}!`,
      )
      .addFields({ name: 'Poll Started', value: `<t:${Math.floor(Date.now() / 1000)}:F>` })
      .setTimestamp();

    const pingContent = config.sessionPingRoleId ? `<@&${config.sessionPingRoleId}>` : undefined;

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('ssp_vote').setLabel(`Vote (0/${votesNeeded})`).setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('ssp_voters').setLabel('View Voters').setStyle(ButtonStyle.Secondary),
    );

    await interaction.reply({ content: pingContent, embeds: [embed], components: [row] });
    const sentMessage = await interaction.fetchReply();

    createPoll(sentMessage.id, {
      votesNeeded,
      autostart,
      guildId: interaction.guild.id,
      channelId: interaction.channel.id,
    });

    await sessionLog.logPollStarted(interaction.guild, { starterUser: interaction.user, votesNeeded });
  },
};
