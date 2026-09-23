const { EmbedBuilder } = require('discord.js');
const config = require('../config');

async function getLogChannel(guild) {
  if (!config.sessionLogChannelId) return null;
  return guild.channels.cache.get(config.sessionLogChannelId)
    ?? await guild.channels.fetch(config.sessionLogChannelId).catch(() => null);
}

async function logPollStarted(guild, { starterUser, votesNeeded }) {
  const channel = await getLogChannel(guild);
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setColor(0xF1A208)
    .setTitle('Session Poll Started')
    .addFields(
      { name: 'Started By', value: `<@${starterUser.id}>`, inline: true },
      { name: 'Vote Count', value: `0/${votesNeeded}`, inline: true },
    )
    .setTimestamp();

  await channel.send({ embeds: [embed] }).catch(() => {});
}

async function logSessionStarted(guild, { starterUserId, voteInfo }) {
  const channel = await getLogChannel(guild);
  if (!channel) return;

  const startedByValue = starterUserId ? `<@${starterUserId}>` : 'Auto-started via poll';
  const voteCountValue = voteInfo ? `${voteInfo.votes}/${voteInfo.needed}` : 'N/A';

  const embed = new EmbedBuilder()
    .setColor(0x2ECC71)
    .setTitle('Session Started')
    .addFields(
      { name: 'Started By', value: startedByValue, inline: true },
      { name: 'Vote Count', value: voteCountValue, inline: true },
    )
    .setTimestamp();

  await channel.send({ embeds: [embed] }).catch(() => {});
}

async function logSessionEnded(guild, { enderUser, maxPlayers, maxQueue, membersGained }) {
  const channel = await getLogChannel(guild);
  if (!channel) return;

  const sign = membersGained > 0 ? '+' : '';

  const embed = new EmbedBuilder()
    .setColor(0xE74C3C)
    .setTitle('Session Ended')
    .addFields(
      { name: 'Ended By', value: `<@${enderUser.id}>` },
      { name: 'Max Players', value: `${maxPlayers}`, inline: true },
      { name: 'Max Queue', value: `${maxQueue}`, inline: true },
      { name: 'Members Gained', value: `${sign}${membersGained}`, inline: true },
    )
    .setTimestamp();

  await channel.send({ embeds: [embed] }).catch(() => {});
}

module.exports = { logPollStarted, logSessionStarted, logSessionEnded };
