const { EmbedBuilder, time } = require('discord.js');

module.exports = {
  name: 'ping',

  async execute(message) {
    if (!message.channel) return;

    try {
      const sent = await message.reply('Working on it...');

      const roundTrip = sent.createdTimestamp - message.createdTimestamp;
      const startTime = Math.floor((Date.now() - (process.uptime() * 1000)) / 1000);
      const uptimeTimestamp = time(startTime, 'R');

      const embed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle('🏓 Pong!')
        .addFields(
          { name: 'Bot Latency', value: `${roundTrip}ms`, inline: true },
          { name: 'API Latency', value: `${Math.round(message.client.ws.ping)}ms`, inline: true },
          { name: 'Online Since', value: uptimeTimestamp, inline: true }
        );

      await sent.edit({ content: null, embeds: [embed] });
    } catch (error) {
      console.error('Error executing ping command:', error);
    }
  },
};