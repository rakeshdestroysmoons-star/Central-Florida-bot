const { PermissionFlagsBits } = require('discord.js');
const config = require('../config');
const { hasRankOrHigher } = require('../utils/rankCheck');
const { lockdownGuild } = require('../utils/lockdown');
const { sendSecurityAlert } = require('../utils/securityLog');

module.exports = {
  name: 'lockdown',

  async execute(message, args) {
    if (!message.guild || !message.member) return;

    const allowed =
      hasRankOrHigher(message.member, config.highRankRoleId) ||
      message.member.permissions.has(PermissionFlagsBits.Administrator);
    if (!allowed) return message.channel.send("You can't use this command.");

    const reason = args.join(' ') || 'No reason provided';
    const notice = await message.channel.send('🔒 Locking down the server...');

    try {
      const result = await lockdownGuild(message.guild, { reason, by: message.author.tag });

      if (result.alreadyLocked) {
        return notice.edit('The server is already in lockdown. Use `-unlock` to lift it.');
      }

      await notice.edit(
        `🔒 **Lockdown active.** Locked ${result.locked} channel(s)` +
        `${result.failed ? ` (${result.failed} failed - check my permissions)` : ''}. ` +
        `Use \`-unlock\` to lift it.`,
      );

      await sendSecurityAlert(message.guild, {
        title: '🔒 Server lockdown',
        color: 0xE67E22,
        fields: [
          { name: 'Started by', value: `${message.author.tag} (${message.author.id})`, inline: true },
          { name: 'Channels locked', value: `${result.locked}`, inline: true },
          { name: 'Reason', value: reason },
        ],
      });
    } catch (error) {
      console.error('Error executing lockdown:', error);
      return notice.edit('An error occurred while locking down the server.').catch(() => {});
    }
  },
};
