const { EmbedBuilder } = require('discord.js');
const COLORS = require('./actionColors');

/**
 * The "no argument given" help card - shown when a command is run without
 * a target, matching the "Command: x / description / Syntax + Example" style.
 */
function buildUsageEmbed(client, { name, description, syntax, example }) {
  return new EmbedBuilder()
    .setColor(COLORS.default)
    .setAuthor({ name: 'Florida Management help', iconURL: client.user.displayAvatarURL() })
    .setTitle(`Command: ${name}`)
    .setDescription(`${description}\n\`\`\`\nSyntax: ${syntax}\nExample: ${example}\n\`\`\``);
}

/**
 * The confirmation embed sent after a mod action succeeds. Returned as
 * { content, embeds } - content holds the ping (kept OUTSIDE the embed),
 * embeds holds the details. Meant to be sent as a fresh message
 * (channel.send), not a reply to the invoking command.
 */
function buildActionMessage({ action, title, target, moderator, reason, extra }) {
  const embed = new EmbedBuilder()
    .setColor(COLORS[action.toLowerCase()] ?? COLORS.default)
    .setTitle(title)
    .addFields(
      { name: 'User', value: `${target.tag} (${target.id})`, inline: true },
      { name: 'Moderator', value: `${moderator.tag} (${moderator.id})`, inline: true },
      { name: 'Reason', value: reason || 'No reason provided', inline: false },
    )
    .setTimestamp();

  if (extra) embed.addFields({ name: 'Details', value: extra, inline: false });

  return {
    content: `<@${target.id}>`,
    embeds: [embed],
  };
}

module.exports = { buildUsageEmbed, buildActionMessage };
