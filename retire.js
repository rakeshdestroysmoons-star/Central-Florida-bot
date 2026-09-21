const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const { getRobloxIdFromUsername } = require('../utils/robloxLookup');
const { hasRankOrHigher } = require('../utils/rankCheck');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('retire')
    .setDescription('Log a staff resignation to the retirement log')
    .addUserOption(option =>
      option.setName('user').setDescription('The Discord user who resigned').setRequired(true))
    .addStringOption(option =>
      option.setName('roblox_username').setDescription('Their Roblox username').setRequired(true))
    .addStringOption(option =>
      option.setName('rank').setDescription('Their rank at resignation').setRequired(true))
    .addStringOption(option =>
      option.setName('reason').setDescription('Reason for resignation').setRequired(true)),

  async execute(interaction) {
    if (!hasRankOrHigher(interaction.member, config.highRankRoleId)) {
      return interaction.reply({ content: 'You need to be High Rank/Internal Affairs or higher to use this.', flags: MessageFlags.Ephemeral });
    }

    if (!config.retirementLogChannelId) {
      return interaction.reply({ content: 'RETIREMENT_LOG_CHANNEL_ID is not set in .env, so I have nowhere to log this.', flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const targetUser = interaction.options.getUser('user');
    const robloxUsername = interaction.options.getString('roblox_username');
    const rank = interaction.options.getString('rank');
    const reason = interaction.options.getString('reason');

    const robloxId = await getRobloxIdFromUsername(robloxUsername);
    const dateString = new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' });

    const embed = new EmbedBuilder()
      .setColor(0x2B2D31)
      .setTitle('Retirement Log')
      .setDescription(
        `**Their Roblox Username:** ${robloxUsername}\n` +
        `**Their Roblox ID:** ${robloxId ?? 'Not found'}\n` +
        `**Their Discord Username:** ${targetUser.username}\n` +
        `**Their ID:** ${targetUser.id}\n` +
        `**Date of Resignation:** ${dateString}\n` +
        `**Rank at Resignation:** ${rank}\n` +
        `**Reason for Resignation:** ${reason}`,
      )
      .setThumbnail(targetUser.displayAvatarURL())
      .setTimestamp();

    const logChannel = interaction.guild.channels.cache.get(config.retirementLogChannelId)
      ?? await interaction.guild.channels.fetch(config.retirementLogChannelId).catch(() => null);

    if (!logChannel) {
      return interaction.editReply("Couldn't find the retirement log channel — check RETIREMENT_LOG_CHANNEL_ID.");
    }

    await logChannel.send({ embeds: [embed] });
    await interaction.editReply('Retirement logged.');
  },
};
