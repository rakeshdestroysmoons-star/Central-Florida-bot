const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const { saveInfraction } = require('../utils/infractionStore');
const { buildInfractionEmbed, buildInfractionButtons } = require('../utils/infractionEmbed');
const { logInfractionAudit } = require('../utils/infractionAuditLog');
const { hasRankOrHigher } = require('../utils/rankCheck');
const { applyInfractionRoleChanges } = require('../utils/infractionRoleAutomation');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('staffinfraction')
    .setDescription('Create a staff infraction report')
    .addUserOption(option =>
      option.setName('user').setDescription('The staff member this infraction is for').setRequired(true))
    .addStringOption(option =>
      option.setName('infraction').setDescription('Type of infraction').setRequired(true)
        .addChoices(
          { name: 'Termination', value: 'Termination' },
          { name: 'Training Team Termination', value: 'Training Team Termination' },
          { name: 'Demotion', value: 'Demotion' },
          { name: 'Retraining', value: 'Retraining' },
          { name: 'Suspension', value: 'Suspension' },
          { name: 'Strike', value: 'Strike' },
          { name: 'Warning', value: 'Warning' },
          { name: 'Notice', value: 'Notice' },
          { name: 'Blacklist', value: 'Blacklist' },
        ))
    .addStringOption(option =>
      option.setName('reason').setDescription('Reason for the infraction').setRequired(true))
    .addStringOption(option =>
      option.setName('appealable').setDescription('Can this infraction be appealed?').setRequired(true)
        .addChoices({ name: 'Yes', value: 'Yes' }, { name: 'No', value: 'No' }))
    .addStringOption(option =>
      option.setName('duration_or_rank').setDescription('For Suspension: duration (10m/3d/1w). For Demotion: the new rank name.').setRequired(false))
    .addStringOption(option =>
      option.setName('notes').setDescription('Additional notes').setRequired(false)),

  async execute(interaction) {
    if (!hasRankOrHigher(interaction.member, config.highRankRoleId)) {
      return interaction.reply({ content: 'You need to be High Rank/Internal Affairs or higher to use this.', flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const targetUser = interaction.options.getUser('user');
    const infractionType = interaction.options.getString('infraction');
    const durationOrRank = interaction.options.getString('duration_or_rank') || '';

    const record = {
      targetId: targetUser.id,
      moderatorTag: interaction.user.tag,
      moderatorAvatar: interaction.user.displayAvatarURL(),
      infraction: infractionType,
      reason: interaction.options.getString('reason'),
      appealable: interaction.options.getString('appealable'),
      notes: interaction.options.getString('notes') || '',
      durationOrRank,
      timestamp: Math.floor(Date.now() / 1000),
      guildId: interaction.guild.id,
    };

    const targetChannelId = config.infractionLogChannelId ?? config.logChannelId;
    const channel = targetChannelId
      ? (interaction.guild.channels.cache.get(targetChannelId) ?? await interaction.guild.channels.fetch(targetChannelId).catch(() => null))
      : interaction.channel;

    if (!channel) {
      return interaction.editReply("Couldn't find the infraction log channel — check INFRACTION_LOG_CHANNEL_ID.");
    }

    record.channelId = channel.id;

    const sentMessage = await channel.send({
      content: `<@${targetUser.id}>`,
      embeds: [buildInfractionEmbed(record)],
      components: buildInfractionButtons(),
    });

    saveInfraction(sentMessage.id, record);

    await logInfractionAudit(interaction.guild, {
      type: 'Issued',
      record,
      actionByUser: interaction.user,
    });

    let roleNotes = [];
    const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
    if (targetMember) {
      roleNotes = await applyInfractionRoleChanges(targetMember, { infraction: infractionType, durationOrRank });
    } else {
      roleNotes = ["Target isn't in the server — skipped automatic role changes."];
    }

    const roleNoteText = roleNotes.length ? `\n\n**Role changes:**\n${roleNotes.join('\n')}` : '';

    if (channel.id === interaction.channel.id) {
      await interaction.editReply(`Infraction posted.${roleNoteText}`);
    } else {
      await interaction.editReply(`Infraction logged.${roleNoteText}`);
    }
  },
};