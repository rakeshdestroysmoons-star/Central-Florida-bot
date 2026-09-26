const { buildHelpEmbed } = require('../utils/helpEmbed');
const config = require('../config');

module.exports = {
  name: 'send',
  async execute(message, args) {
    if (config.MANAGEMENT_ROLE_ID && !message.member.roles.cache.has(config.MANAGEMENT_ROLE_ID)) {
      return; // silently ignore — don't reveal the command exists to non-admins
    }

    const content = args.join(' ');
    if (!content) {
      return message.reply({ embeds: [buildHelpEmbed(module.exports)] });
    }

    await message.delete().catch(() => null);
    await message.channel.send({ content });
  }
};
