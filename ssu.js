const { SlashCommandBuilder, MessageFlags, GatewayIntentBits } = require('discord.js');
const config = require('../config');
const { postSessionStartup } = require('../utils/postSessionStartup');
const { hasRankOrHigher } = require('../utils/rankCheck');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ssu')
    .setDescription('Post a Session Start Up announcement'),

  async execute(interaction) {
    if (!hasRankOrHigher(interaction.member, config.highRankRoleId)) {
      return interaction.reply({ content: 'You need to be High Rank/Internal Affairs or higher to use this.', flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await postSessionStartup(interaction.channel, { startedByUserId: interaction.user.id });
    await interaction.editReply('Session startup posted.');
  },
};
