const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const { hasRankOrHigher } = require('../utils/rankCheck');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('reinstate')
    .setDescription('Log a staff reinstatement')
    .addStringOption(option =>
      option.setName('retirement_message_id').setDescription('Message ID of the original retirement log entry').setRequired(true))
    .addStringOption(option =>
      option.setName('roblox_username').setDescription('Their Roblox username').setRequired(true))
    .addStringOption(option =>
      option.setName('reinstatement_rank').setDescription('Rank they are being reinstated to').setRequired(true))
    .addStringOption(option =>
      option.setName('notes').setDescription('Additional notes').setRequired(false)),

  async execute(interaction) {
    if (!hasRankOrHigher(interaction.member, config.highRankRoleId)) {
      return interaction.reply({ content: 'You need to be High Rank/Internal Affairs or higher to use this.', flags: MessageFlags.Ephemeral });
    }

    if (!config.retirementLogChannelId) {
      return interaction.reply({ content: 'RETIREMENT_LOG_CHANNEL_ID is not set in .env, so I have no retirement log to check the message ID against.', flags: MessageFlags.Ephemeral });
    }
    if (!config.reinstatementLogChannelId) {
      return interaction.reply({ content: 'REINSTATEMENT_LOG_CHANNEL_ID is not set in .env, so I have nowhere to log this.', flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const retirementMessageId = interaction.options.getString('retirement_message_id');
    const robloxUsername = interaction.options.getString('roblox_username');
    const reinstatementRank = interaction.options.getString('reinstatement_rank');
    const notes = interaction.options.getString('notes');

    const retirementChannel = interaction.guild.channels.cache.get(config.retirementLogChannelId)
      ?? await interaction.guild.channels.fetch(config.retirementLogChannelId).catch(() => null);

    const reinstatementChannel = interaction.guild.channels.cache.get(config.reinstatementLogChannelId)
      ?? await interaction.guild.channels.fetch(config.reinstatementLogChannelId).catch(() => null);

    if (!reinstatementChannel) {
      return interaction.editReply("Couldn't find the reinstatement log channel — check REINSTATEMENT_LOG_CHANNEL_ID.");
    }

    const originalMessage = retirementChannel
      ? await retirementChannel.messages.fetch(retirementMessageId).catch(() => null)
      : null;
    const messageIdLine = originalMessage
      ? `[${retirementMessageId}](${originalMessage.url})`
      : `${retirementMessageId} *(not found in <#${config.retirementLogChannelId}> — double check the ID)*`;

    const embed = new EmbedBuilder()
      .setColor(0x2ECC71)
      .setTitle(`${config.communityName} Staff Reinstatement`)
      .addFields(
        { name: 'Message ID of Retirement Log:', value: messageIdLine },
        { name: 'Their Roblox Username:', value: robloxUsername },
        { name: 'Reinstatement Rank:', value: reinstatementRank },
        { name: 'Additional Notes:', value: notes || 'None' },
      )
      .setFooter({ text: `Signed, ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
      .setTimestamp();

    await reinstatementChannel.send({ embeds: [embed] });
    await interaction.editReply('Reinstatement logged.');
  },
};
