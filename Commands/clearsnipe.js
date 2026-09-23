const { PermissionFlagsBits } = require('discord.js');
const { clearSnipes } = require('../utils/snipeStore');

module.exports = {
  name: 'clearsnipe',
  aliases: ['cs'],
  permissions: PermissionFlagsBits.ManageMessages,

  async execute(message) {
    // Prevent usage in Direct Messages
    if (!message.guild) return;

    try {
      clearSnipes(message.channel.id);
      await message.channel.send('Cleared all sniped messages for this channel.');
    } catch (error) {
      console.error('Error clearing snipes:', error);
      await message.channel.send('An error occurred while clearing sniped messages.');
    }
  },
};