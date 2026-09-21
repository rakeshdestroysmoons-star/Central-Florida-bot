const { PermissionFlagsBits, EmbedBuilder, AttachmentBuilder } = require('discord.js');
const config = require('../config');

function formatLine(msg) {
  const date = msg.createdAt.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
  const time = msg.createdAt.toLocaleTimeString('en-US', { hour12: false });
  const author = msg.author ? `${msg.author.username} (${msg.author.id})` : 'Unknown user';
  const content = msg.content || (msg.attachments.size ? '[attachment]' : '[no content]');
  return `${date} @ ${time} - ${author}: ${content}`;
}

module.exports = {
  name: 'purge',
  aliases: ['p'],
  permissions: PermissionFlagsBits.ManageMessages,

  async execute(message, args) {
    // Prevent DM usage
    if (!message.guild || !message.member) return;

    const amount = parseInt(args[0], 10);

    if (!amount || isNaN(amount) || amount < 1 || amount > 100) {
      // Fixed: corrected message.chanel -> message.channel
      return message.channel.send('Usage: `-purge <amount>` — amount must be between 1 and 100.');
    }

    try {
      // Fetch requested amount + 1 to include the user's trigger message
      const fetched = await message.channel.messages.fetch({ limit: amount + 1 });
      
      // Filter out messages older than 14 days (Discord API restriction for bulkDelete)
      const twoWeeksAgo = Date.now() - (14 * 24 * 60 * 60 * 1000);
      const validMessages = fetched.filter(m => m.createdTimestamp > twoWeeksAgo);

      if (validMessages.size === 0) {
        return message.channel.send('No messages found that are under 14 days old (Discord cannot bulk delete older messages).');
      }

      const deleted = await message.channel.bulkDelete(validMessages, true);
      
      // Filter out the command message itself from the log transcript
      const logMessages = [...deleted.values()]
        .filter(m => m.id !== message.id)
        .sort((a, b) => a.createdTimestamp - b.createdTimestamp);

      const transcript = logMessages.map(formatLine).join('\n') || 'No logged messages.';
      const attachment = new AttachmentBuilder(Buffer.from(transcript, 'utf8'), { name: 'messages.txt' });

      const uniqueAuthors = [...new Set(logMessages.map(m => m.author?.id).filter(Boolean))];
      const membersLine = uniqueAuthors.length ? uniqueAuthors.map(id => `<@${id}>`).join(', ') : 'None';

      const embed = new EmbedBuilder()
        .setColor(0x2B2D31)
        .setTitle('Bulk Message Delete')
        .setDescription(
          `**${logMessages.length} message(s)** deleted in <#${message.channel.id}> at <t:${Math.floor(Date.now() / 1000)}:F>\n` +
          `**Members**: ${membersLine}`
        )
        .setTimestamp();

      if (config.messageLogChannelId) {
        const logChannel = message.guild.channels.cache.get(config.messageLogChannelId)
          ?? await message.guild.channels.fetch(config.messageLogChannelId).catch(() => null);
        if (logChannel) {
          await logChannel.send({ embeds: [embed], files: [attachment] }).catch(() => {});
        }
      }

      const confirmation = await message.channel.send(`Purged ${logMessages.length} message(s).`);
      setTimeout(() => confirmation.delete().catch(() => {}), 5000);
    } catch (err) {
      console.error('Error executing purge:', err);
      return message.channel.send(`Couldn't delete those messages: ${err.message}`);
    }
  },
};