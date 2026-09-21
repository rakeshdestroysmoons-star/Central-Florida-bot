const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const erlcStats = require('../utils/erlcStats');
const { clearAllPanels } = require('../utils/liveSessionPanels');
const { hasRankOrHigher } = require('../utils/rankCheck');
const sessionLog = require('../utils/sessionLog');

function formatHours(ms) {
  const hours = ms / (1000 * 60 * 60);
  return `${hours.toFixed(hours < 10 ? 1 : 0)} Hours`;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ssd')
    .setDescription('Post a Session Shutdown announcement'),

  async execute(interaction) {
    if (!hasRankOrHigher(interaction.member, config.highRankRoleId)) {
      return interaction.reply({ content: 'You need to be High Rank/Internal Affairs or higher to use this.', flags: MessageFlags.Ephemeral });
    }

    const sessionResult = erlcStats.endSession(interaction.guild.memberCount);
    const stats = erlcStats.getStats();
    clearAllPanels();

    const embed = new EmbedBuilder()
      .setColor(0xE74C3C)
      .setTitle('Session Offline')
      .setDescription(
        `The ${config.communityName} in-game server is offline ${config.emojiFlorida}\n\n` +
        `Our High-Ranking team has started an SSD. Our in-game server is offline, do not attempt to join it while it is offline. ` +
        `If demand for an in-game session persists another session poll may be held. We thank you for your understanding, have a good day! ${config.emojiRedLoading}`,
      )
      .addFields(
        { name: 'Largest Queue:', value: `${stats.largestQueue} Players`, inline: true },
        { name: 'Longest Session:', value: formatHours(stats.longestSessionMs), inline: true },
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });

    await sessionLog.logSessionEnded(interaction.guild, {
      enderUser: interaction.user,
      maxPlayers: sessionResult.maxPlayers,
      maxQueue: sessionResult.maxQueue,
      membersGained: sessionResult.membersGained,
    });

    if (sessionResult.durationMs) console.log(`Session ended, ran for ${formatHours(sessionResult.durationMs)}`);
  },
};
