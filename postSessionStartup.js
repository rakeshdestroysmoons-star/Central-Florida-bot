const { EmbedBuilder } = require('discord.js');
const config = require('../config');
const erlcClient = require('./erlcClient');
const erlcStats = require('./erlcStats');
const { addPanel } = require('./liveSessionPanels');
const sessionLog = require('./sessionLog');

async function fetchLiveCounts() {
  let currentPlayers = '?';
  let maxPlayers = '?';
  let queueCount = '?';

  try {
    const status = await erlcClient.getServerStatus();
    currentPlayers = status.CurrentPlayers ?? '?';
    maxPlayers = status.MaxPlayers ?? '?';
    queueCount = Array.isArray(status.Queue) ? status.Queue.length : 0;
    erlcStats.recordLiveCounts(
      typeof currentPlayers === 'number' ? currentPlayers : null,
      queueCount,
    );
  } catch (err) {
    console.error('Failed to fetch ERLC server status:', err.message);
  }

  return { currentPlayers, maxPlayers, queueCount };
}

function buildSessionEmbed({ currentPlayers, maxPlayers, queueCount }) {
  return new EmbedBuilder()
    .setColor(0x2ECC71)
    .setTitle('Session Start Up')
    .setDescription(
      `The ${config.communityName} session is active and functional ${config.emojiLoadingOnline}\n\n` +
      `Our ER:LC server has started up and is open for anyone to come Roleplay! Join using the info below for an active, fun, immersive, and professional experience!`,
    )
    .addFields(
      {
        name: 'Server Information',
        value: `**Server Name:** ${config.serverName}\n**Join Code:** ${config.joinCode}\n**Join Requirements:** ${config.joinRequirements}`,
      },
      { name: 'Current Players', value: `${currentPlayers}/${maxPlayers}`, inline: true },
      { name: 'Queue', value: `${queueCount}`, inline: true },
    )
    .setFooter({ text: 'Updates every minute' })
    .setTimestamp();
}

async function postSessionStartup(channel, { extraPingUserIds = [], startedByUserId = null, voteInfo = null } = {}) {
  const counts = await fetchLiveCounts();
  erlcStats.startSession(channel.guild.memberCount);

  const embed = buildSessionEmbed(counts);

  const pingParts = [];
  if (config.sessionPingRoleId) pingParts.push(`<@&${config.sessionPingRoleId}>`);
  for (const userId of extraPingUserIds) pingParts.push(`<@${userId}>`);

  const sentMessage = await channel.send({
    content: pingParts.length ? pingParts.join(' ') : undefined,
    embeds: [embed],
  });

  addPanel(sentMessage.id, { channelId: channel.id, guildId: channel.guild.id });

  await sessionLog.logSessionStarted(channel.guild, { starterUserId: startedByUserId, voteInfo });
}

module.exports = { postSessionStartup, fetchLiveCounts, buildSessionEmbed };
