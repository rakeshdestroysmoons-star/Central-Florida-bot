const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const { hasRankOrHigher } = require('../utils/rankCheck');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('grantrp')
    .setDescription('Log a roleplay permission grant')
    .addStringOption(option =>
      option.setName('username').setDescription("Roleplayer's Roblox username(s) - comma separated if multiple").setRequired(true))
    .addStringOption(option =>
      option.setName('type').setDescription('Roleplay type (e.g. Bank, Store, Gang, Federal)').setRequired(true)),

  async execute(interaction) {
    if (!hasRankOrHigher(interaction.member, config.juniorModRoleId)) {
      return interaction.reply({ content: "You need to be Junior Moderator or higher to use this.", flags: MessageFlags.Ephemeral });
    }

    const username = interaction.options.getString('username');
    const type = interaction.options.getString('type');

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setAuthor({ name: interaction.guild.name, iconURL: interaction.guild.iconURL() ?? undefined })
      .addFields(
        { name: "Roleplayer's Roblox Username(s):", value: username },
        { name: 'Roleplay Type:', value: type },
      )
      .setFooter({ text: 'Use /grantrp to log Roleplay Permissions.' })
      .setTimestamp();

    const permsNote = config.rpPermsChannelId
      ? `Ensure to read <#${config.rpPermsChannelId}> before granting permissions especially if you are unsure.`
      : 'Ensure you have read the roleplay permissions guidelines before granting permissions, especially if you are unsure.';

    const message = { embeds: [embed], content: permsNote };

    if (config.rpLogChannelId) {
      const logChannel = interaction.guild.channels.cache.get(config.rpLogChannelId)
        ?? await interaction.guild.channels.fetch(config.rpLogChannelId).catch(() => null);
      if (logChannel) {
        await logChannel.send(message);
        return interaction.reply({ content: 'Roleplay permission logged.', flags: MessageFlags.Ephemeral });
      }
    }

    await interaction.reply(message);
  },
};
