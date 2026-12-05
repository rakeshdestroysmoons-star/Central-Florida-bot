const { PermissionFlagsBits } = require('discord.js');
const config = require('../config');
const { hasRankOrHigher } = require('../utils/rankCheck');
const { unlockGuild } = require('../utils/lockdown');
const { sendSecurityAlert } = require('../utils/securityLog');

module.exports = {
  name: 'unlock',
  aliases: ['unlockdown'],

  async execute(message) {
    if (!message.guild || !message.member) return;

    const allowed =
      hasRankOrHigher(message.member, config.highRankRoleId) ||
      message.member.permissions.has(PermissionFlagsBits.Administrator);
    if (!allowed) return message.channel.send("You can't use this command.");

    const notice = await message.channel.send('🔓 Lifting lockdown...');

    try {
      const result = await unlockGuild(message.guild, { by: message.author.tag });

      if (!result) {
        return notice.edit("The server isn't in lockdown.");
      }

      await notice.edit(
        `🔓 **Lockdown lifted.** Restored ${result.restored} channel(s)` +
        `${result.failed ? ` (${result.failed} failed - check my permissions)` : ''}.`,
      );

      await sendSecurityAlert(message.guild, {
        title: '🔓 Lockdown lifted',
        color: 0x2ECC71,
        fields: [
          { name: 'Lifted by', value: `${message.author.tag} (${message.author.id})`, inline: true },
          { name: 'Channels restored', value: `${result.restored}`, inline: true },
        ],
      });
    } catch (error) {
      console.error('Error executing unlock:', error);
      return notice.edit('An error occurred while lifting the lockdown.').catch(() => {});
    }
  },
};
