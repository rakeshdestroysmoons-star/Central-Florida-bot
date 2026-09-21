const { EmbedBuilder } = require('discord.js');
const { getInfractionsByTarget } = require('../utils/infractionStore');
const { hasRankOrHigher } = require('../utils/rankCheck');
const { buildUsageEmbed } = require('../utils/actionEmbeds');
const config = require('../config');

module.exports = {
  name: 'modlogs',

  async execute(message, args) {
    // Prevent DM usage
    if (!message.guild || !message.member) return;

    if (!hasRankOrHigher(message.member, config.highRankRoleId)) {
      return message.channel.send("You can't use this command.");
    }

    const target = message.mentions.users.first()
      ?? (args[0] ? await message.client.users.fetch(args[0]).catch(() => null) : null);

    if (!target) {
      return message.channel.send({
        embeds: [buildUsageEmbed(message.client, {
          name: 'modlogs',
          description: "Shows a staff member's infraction history",
          syntax: '-modlogs (user)',
          example: '-modlogs jonathan',
        })],
      });
    }

    try {
      const infractions = getInfractionsByTarget(target.id);

      if (!infractions || !infractions.length) {
        return message.reply(`No infractions on record for ${target.tag}.`);
      }

      const embed = new EmbedBuilder()
        .setColor(0x2B2D31)
        .setTitle(`Infraction History — ${target.tag}`)
        .setThumbnail(target.displayAvatarURL())
        .setFooter({ 
          text: `${infractions.length} total infraction(s)${infractions.length > 25 ? ' — showing most recent 25' : ''}` 
        });

      for (const inf of infractions.slice(0, 25)) {
        const status = inf.revoked ? ' (Revoked)' : '';
        const jumpLink = (inf.channelId && inf.guildId && inf.messageId)
          ? `[Jump to record](https://discord.com/channels/${inf.guildId}/${inf.channelId}/${inf.messageId})`
          : 'No link available';

        // Safely truncate reason if it exceeds 200 characters to prevent embed limit crashes
        const cleanReason = inf.reason && inf.reason.length > 200 
          ? `${inf.reason.slice(0, 197)}...` 
          : (inf.reason || 'No reason provided');

        embed.addFields({
          name: `${inf.infraction}${status} — <t:${inf.timestamp}:D>`,
          value: `**Reason:** ${cleanReason}\n${jumpLink}`,
        });
      }

      await message.channel.send({ embeds: [embed] });
    } catch (error) {
      console.error('Error fetching modlogs:', error);
      return message.channel.send('An error occurred while fetching the infraction history.');
    }
  },
};