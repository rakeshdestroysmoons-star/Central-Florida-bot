const { PermissionFlagsBits } = require('discord.js');
const { logModAction } = require('../utils/modLog');
const { buildUsageEmbed, buildActionMessage } = require('../utils/actionEmbeds');

module.exports = {
  name: 'unban',
  aliases: ['ub'],
  permissions: PermissionFlagsBits.BanMembers,

  async execute(message, args) {
    // Prevent DM execution
    if (!message.guild || !message.member) return;

    const query = args[0];

    if (!query) {
      return message.channel.send({
        embeds: [buildUsageEmbed(message.client, {
          name: 'unban',
          description: 'Unbans a previously banned user by their User ID or Username',
          syntax: '-unban (user ID or username) [reason]',
          example: '-unban 123456789012345678 Mistake ban',
        })],
      });
    }

    try {
      // Fetch all banned users in the server
      const bans = await message.guild.bans.fetch();
      
      // Match by User ID or exact username/tag
      const banInfo = bans.find(b => 
        b.user.id === query || 
        b.user.username.toLowerCase() === query.toLowerCase() ||
        b.user.tag.toLowerCase() === query.toLowerCase()
      );

      if (!banInfo) {
        return message.reply(`Couldn't find a banned user matching "${query}". Make sure you provided a valid User ID or exact username.`);
      }

      const reason = args.slice(1).join(' ') || 'No reason provided';
      const bannedUser = banInfo.user;

      await message.guild.members.unban(bannedUser.id, `Unbanned by ${message.author.tag}: ${reason}`);

      await message.channel.send(buildActionMessage({
        action: 'unban',
        title: 'Unbanned',
        target: bannedUser,
        moderator: message.author,
        reason,
      }));

      await logModAction(message.guild, {
        action: 'unban',
        target: bannedUser,
        moderator: message.author,
        reason,
      });
    } catch (error) {
      console.error('Error executing unban command:', error);
      return message.reply('An error occurred while attempting to unban that user.');
    }
  },
};