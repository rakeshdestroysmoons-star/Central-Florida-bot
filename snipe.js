const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { getSnipes } = require('../utils/snipeStore');

module.exports = {
  name: 'snipe',
  aliases: ['s'],
  permissions: PermissionFlagsBits.ManageMessages,

  async execute(message, args) {ge
    if (!message.guild) return;

    try {
      const snipes = getSnipes(message.channel.id) || [];

      if (!snipes.length) {
        return message.channel.send('There is nothing to snipe in this channel (or it expired after 2 hours).');
      }

      const index = args[0] && !isNaN(args[0]) ? Math.max(1, parseInt(args[0], 10)) - 1 : 0;
      const snipe = snipes[index];

      if (!snipe) {
        return message.channel.send(`There's no deletion at position ${index + 1}. Only ${snipes.length} stored right now.`);
      }

      const embed = new EmbedBuilder()
        .setAuthor({ name: snipe.authorTag, iconURL: snipe.authorAvatar ?? undefined })
        .setDescription(snipe.content || '*No text content*')
        .setColor(0x5865F2)
        .setFooter({ text: `Deletion ${index + 1} of ${snipes.length} • expires 2h after deletion` })
        .setTimestamp(snipe.timestamp);

      if (snipe.attachmentUrl) embed.setImage(snipe.attachmentUrl);

      await message.channel.send({ embeds: [embed] });
    } catch (error) {
      console.error('Error executing snipe command:', error);
      return message.channel.send('An error occurred while trying to fetch sniped messages.');
    }
  },
};