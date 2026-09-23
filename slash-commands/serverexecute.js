const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const erlcClient = require('../utils/erlcClient');
const { hasRankOrHigher } = require('../utils/rankCheck');

const COMMANDS = [
  'admin', 'ban', 'down', 'heal', 'hint', 'kick', 'kill', 'load', 'message', 'mod',
  'privatemessage', 'refresh', 'respawn', 'shutdown', 'stopdumpsterfire', 'teleport',
  'time', 'unadmin', 'unban', 'unmod', 'weather',
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('serverexecute')
    .setDescription('Run a command on the ERLC server')
    .addStringOption(option =>
      option.setName('command').setDescription('The command to run in-game').setRequired(true)
        .addChoices(...COMMANDS.map(c => ({ name: c, value: c }))))
    .addStringOption(option =>
      option.setName('target').setDescription('Roblox username/ID (or message text for message/privatemessage)').setRequired(false)),

  async execute(interaction) {
    if (!hasRankOrHigher(interaction.member, config.highRankRoleId)) {
      return interaction.reply({ content: 'You need to be High Rank/Internal Affairs or higher to use this.', flags: MessageFlags.Ephemeral });
    }

    const command = interaction.options.getString('command');
    const target = interaction.options.getString('target');
    const commandString = `:${command}${target ? ` ${target}` : ''}`;

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      await erlcClient.runCommand(commandString);
      await interaction.editReply(`Ran \`${commandString}\` on the server.`);
    } catch (err) {
      await interaction.editReply(`Failed to run that command: ${err.message}`);
    }
  },
};
