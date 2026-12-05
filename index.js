const fs = require('node:fs');
const path = require('node:path');
const {
  Client, Collection, GatewayIntentBits, Partials, Events,
  EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags,
  ModalBuilder, TextInputBuilder, TextInputStyle,
} = require('discord.js');
const config = require('./config');
const { addSnipe, startCleanupInterval } = require('./utils/snipeStore');
const { getPoll, toggleVote, markCompleted } = require('./utils/sessionPolls');
const { postSessionStartup, fetchLiveCounts, buildSessionEmbed } = require('./utils/postSessionStartup');
const { getAllPanels, removePanel } = require('./utils/liveSessionPanels');
const { getInfraction, updateInfraction } = require('./utils/infractionStore');
const { buildInfractionEmbed, buildInfractionButtons } = require('./utils/infractionEmbed');
const { logInfractionAudit } = require('./utils/infractionAuditLog');
const { getSuggestion, toggleVote: toggleSuggestionVote, markReviewed } = require('./utils/suggestionStore');
const { buildSuggestionEmbed, buildSuggestionButtons } = require('./utils/suggestionEmbed');
const { hasRankOrHigher } = require('./utils/rankCheck');
const { getNextTicketNumber } = require('./utils/ticketStore');
const {
  buildTicketNumberMessage,
  buildReasonResponseEmbed,
  getTicketTypeByCategoryId,
} = require('./utils/ticketEmbeds');
const erlcClient = require('./utils/erlcClient');
const erlcStats = require('./utils/erlcStats');
const { handleJoin } = require('./utils/antiRaid');
const { handleMessage: handleSpam } = require('./utils/antiSpam');
const { handleAuditEntry, trackChannel, primeChannelCache } = require('./utils/antiNuke');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildModeration,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

client.commands = new Collection();
const commandsPath = path.join(__dirname, 'commands');
for (const file of fs.readdirSync(commandsPath).filter(f => f.endsWith('.js'))) {
  const command = require(path.join(commandsPath, file));
  if (!command.name || !command.execute) {
    console.warn(`[WARNING] Prefix command at ${file} is missing "name" or "execute".`);
    continue;
  }
  client.commands.set(command.name, command);
  if (Array.isArray(command.aliases)) {
    for (const alias of command.aliases) client.commands.set(alias, command);
  }
}

client.slashCommands = new Collection();
const slashCommandsPath = path.join(__dirname, 'slash-commands');
for (const file of fs.readdirSync(slashCommandsPath).filter(f => f.endsWith('.js'))) {
  const command = require(path.join(slashCommandsPath, file));
  if (!command.data || !command.execute) {
    console.warn(`[WARNING] Slash command at ${file} is missing "data" or "execute".`);
    continue;
  }
  client.slashCommands.set(command.data.name, command);
}

client.on(Events.MessageDelete, async message => {
  if (!message.guild) return;
  if (message.author?.bot) return;

  if (!message.partial) {
    addSnipe(message.channel.id, {
      content: message.content || null,
      authorTag: message.author?.tag ?? 'Unknown user',
      authorAvatar: message.author?.displayAvatarURL?.() ?? null,
      attachmentUrl: message.attachments.first()?.url ?? null,
    });
  }

  if (!config.messageLogChannelId) return;

  const logChannel = message.guild.channels.cache.get(config.messageLogChannelId)
    ?? await message.guild.channels.fetch(config.messageLogChannelId).catch(() => null);
  if (!logChannel) return;

  const authorLine = message.partial || !message.author
    ? 'Message from an unknown user (not cached)'
    : `Message from <@${message.author.id}>`;
  const sentAtLine = message.partial || !message.createdAt
    ? ''
    : `\nIt was sent at ${message.createdAt.toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}`;

  const embed = new EmbedBuilder()
    .setColor(0x2B2D31)
    .setTitle('🗑️ Message Deleted')
    .setDescription(`${authorLine} deleted in <#${message.channel.id}>${sentAtLine}`)
    .addFields({
      name: 'Message Content',
      value: message.partial ? '*Content unavailable — message was not cached before deletion*' : (message.content || '*No text content*'),
    })
    .setFooter({ text: `User ID: ${message.author?.id ?? 'Unknown'}` })
    .setTimestamp();

  await logChannel.send({ embeds: [embed] }).catch(() => {});
});

client.on(Events.MessageUpdate, async (oldMessage, newMessage) => {
  if (!newMessage.guild) return;
  if (newMessage.author?.bot) return;
  if (newMessage.partial || oldMessage.partial) return;
  if (oldMessage.content === newMessage.content) return;
  if (!config.messageLogChannelId) return;

  const logChannel = newMessage.guild.channels.cache.get(config.messageLogChannelId)
    ?? await newMessage.guild.channels.fetch(config.messageLogChannelId).catch(() => null);
  if (!logChannel) return;

  const embed = new EmbedBuilder()
    .setColor(0xF1C40F)
    .setTitle('✏️ Message Edited')
    .setDescription(
      `Message from <@${newMessage.author.id}> edited in <#${newMessage.channel.id}>\n` +
      `[Jump to message](${newMessage.url})`,
    )
    .addFields(
      { name: 'Before', value: oldMessage.content || '*No text content*' },
      { name: 'After', value: newMessage.content || '*No text content*' },
    )
    .setFooter({ text: `User ID: ${newMessage.author.id}` })
    .setTimestamp();

  await logChannel.send({ embeds: [embed] }).catch(() => {});
});

// Some ticket bots create the channel first, then move it into the category
// a moment later - so we check on both creation AND any parent-category change,
// and track which channels we've already posted to so it never double-fires.
const postedTicketChannels = new Set();

async function maybePostTicketIntro(channel) {
  if (!channel.guild) return;
  if (!channel.isTextBased?.()) return;
  if (postedTicketChannels.has(channel.id)) return;

  // Figure out which of the three ticket types (affairs / general / command) this channel's category is
  const ticketType = getTicketTypeByCategoryId(channel.parentId);

  if (!ticketType) {
    console.log(`Channel created/updated: #${channel.name} (parent: ${channel.parentId ?? 'none'}) - doesn't match a configured ticket category, skipping.`);
    return;
  }

  postedTicketChannels.add(channel.id);
  const ticketNumber = getNextTicketNumber();

  // Small delay so this lands below Ticket Bot's own intro message instead of racing it
  setTimeout(() => {
    channel.send(buildTicketNumberMessage(ticketNumber, ticketType)).catch(err => console.error('Failed to send ticket number message:', err.message));
  }, 3000);
}

client.on(Events.ChannelCreate, channel => {
  trackChannel(channel);
  maybePostTicketIntro(channel);
});

client.on(Events.ChannelUpdate, (oldChannel, newChannel) => {
  trackChannel(newChannel);
  maybePostTicketIntro(newChannel);
});

// Anti-nuke: watches the audit log for mass role/channel destruction.
client.on(Events.GuildAuditLogEntryCreate, (entry, guild) => {
  handleAuditEntry(entry, guild).catch(err => console.error('[security] Anti-nuke check failed:', err.message));
});

client.on(Events.GuildMemberAdd, async member => {
  // Anti-raid check comes first - if they got banned, skip welcome/log messages.
  const raidBanned = await handleJoin(member).catch(err => {
    console.error('[security] Anti-raid check failed:', err.message);
    return false;
  });
  if (raidBanned) return;

  if (config.welcomeChannelId) {
    const welcomeChannel = member.guild.channels.cache.get(config.welcomeChannelId)
      ?? await member.guild.channels.fetch(config.welcomeChannelId).catch(() => null);
    if (welcomeChannel) {
      const memberNumber = member.guild.memberCount;
      await welcomeChannel.send(`Welcome <@${member.id}>! You're member #${memberNumber} of ${member.guild.name}.`).catch(() => {});
    }
  }

  if (!config.joinLeaveLogChannelId) return;

  const logChannel = member.guild.channels.cache.get(config.joinLeaveLogChannelId)
    ?? await member.guild.channels.fetch(config.joinLeaveLogChannelId).catch(() => null);
  if (!logChannel) return;

  setTimeout(async () => {
    const freshMember = await member.guild.members.fetch(member.id).catch(() => null);
    const rolesReceived = freshMember
      ? freshMember.roles.cache.filter(r => r.id !== member.guild.id)
      : null;

    const rolesList = rolesReceived && rolesReceived.size
      ? [...rolesReceived.values()].map(r => `<@&${r.id}>`).join(', ')
      : 'None';

    const embed = new EmbedBuilder()
      .setColor(0x2ECC71)
      .setTitle('📥 Member Joined')
      .setThumbnail(member.user.displayAvatarURL())
      .addFields(
        { name: 'User', value: `<@${member.id}> (${member.user.tag})` },
        { name: 'Roles Received', value: rolesList },
      )
      .setFooter({ text: `User ID: ${member.id}` })
      .setTimestamp();

    await logChannel.send({ embeds: [embed] }).catch(() => {});
  }, 3000);
});

client.on(Events.GuildMemberRemove, async member => {
  if (!config.joinLeaveLogChannelId) return;

  const logChannel = member.guild.channels.cache.get(config.joinLeaveLogChannelId)
    ?? await member.guild.channels.fetch(config.joinLeaveLogChannelId).catch(() => null);
  if (!logChannel) return;

  const roles = member.roles?.cache
    ? [...member.roles.cache.values()].filter(r => r.id !== member.guild.id)
    : [];

  const rolesList = roles.length
    ? roles.map(r => `<@&${r.id}>`).join(', ')
    : (member.roles?.cache ? 'None' : 'Unknown (not cached)');

  const embed = new EmbedBuilder()
    .setColor(0xE74C3C)
    .setTitle('📤 Member Left')
    .setThumbnail(member.user?.displayAvatarURL?.() ?? undefined)
    .addFields(
      { name: 'User', value: `${member.user?.tag ?? 'Unknown user'} (${member.id})` },
      { name: 'Roles They Had', value: rolesList },
    )
    .setFooter({ text: `User ID: ${member.id}` })
    .setTimestamp();

  await logChannel.send({ embeds: [embed] }).catch(() => {});
});

client.on(Events.MessageCreate, async message => {
  if (message.author.bot) return;
  if (!message.guild) return;

  // Anti-spam runs on EVERY message, not just commands.
  const spamCaught = await handleSpam(message).catch(err => {
    console.error('[security] Anti-spam check failed:', err.message);
    return false;
  });
  if (spamCaught) return;

  if (!message.content.startsWith(config.prefix)) return;

  const args = message.content.slice(config.prefix.length).trim().split(/\s+/);
  const commandName = args.shift().toLowerCase();
  if (!commandName) return;

  const command = client.commands.get(commandName);
  if (!command) return;

  if (command.permissions && !message.member.permissions.has(command.permissions)) {
    return message.reply("You don't have permission to use that command.");
  }

  try {
    await command.execute(message, args, client);
  } catch (error) {
    console.error(`Error running command "${commandName}":`, error);
    message.reply('Something went wrong running that command.').catch(() => {});
  }
});

client.on(Events.InteractionCreate, async interaction => {
  if (interaction.isChatInputCommand()) {
    const command = client.slashCommands.get(interaction.commandName);
    if (!command) return;

    try {
      await command.execute(interaction, client);
    } catch (error) {
      console.error(`Error running slash command "${interaction.commandName}":`, error);
      const reply = { content: 'Something went wrong running that command.', flags: MessageFlags.Ephemeral };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(reply).catch(() => {});
      } else {
        await interaction.reply(reply).catch(() => {});
      }
    }
    return;
  }

  if (interaction.isButton()) {
    if (interaction.customId === 'ssp_vote') {
      const poll = toggleVote(interaction.message.id, interaction.user.id);
      if (!poll) {
        return interaction.reply({ content: 'This poll is no longer active.', flags: MessageFlags.Ephemeral });
      }

      const voted = poll.voters.has(interaction.user.id);
      const embed = EmbedBuilder.from(interaction.message.embeds[0]);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('ssp_vote').setLabel(`Vote (${poll.voters.size}/${poll.votesNeeded})`).setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('ssp_voters').setLabel('View Voters').setStyle(ButtonStyle.Secondary),
      );

      await interaction.update({ embeds: [embed], components: [row] });
      await interaction.followUp({ content: voted ? 'Vote counted!' : 'Vote removed.', flags: MessageFlags.Ephemeral });

      if (!poll.completed && poll.voters.size >= poll.votesNeeded) {
        markCompleted(interaction.message.id);
        if (poll.autostart) {
          await postSessionStartup(interaction.channel, {
            extraPingUserIds: [...poll.voters],
            voteInfo: { votes: poll.voters.size, needed: poll.votesNeeded },
          });
        } else {
          await interaction.channel.send(`Vote threshold reached (${poll.voters.size}/${poll.votesNeeded})! A staff member can now run \`/ssu\` to start the session.`);
        }
      }
      return;
    }

    if (interaction.customId === 'ssp_voters') {
      const poll = getPoll(interaction.message.id);
      if (!poll || poll.voters.size === 0) {
        return interaction.reply({ content: 'No votes yet.', flags: MessageFlags.Ephemeral });
      }
      const list = [...poll.voters].map(id => `<@${id}>`).join('\n');
      return interaction.reply({ content: `**Voters (${poll.voters.size}/${poll.votesNeeded}):**\n${list}`, flags: MessageFlags.Ephemeral });
    }

    if (interaction.customId === 'infraction_edit') {
      if (!hasRankOrHigher(interaction.member, config.highRankRoleId)) {
        return interaction.reply({ content: 'You need to be High Rank/Internal Affairs or higher to edit infractions.', flags: MessageFlags.Ephemeral });
      }

      const record = getInfraction(interaction.message.id);
      if (!record) {
        return interaction.reply({ content: "Couldn't find this infraction's data (bot may have restarted).", flags: MessageFlags.Ephemeral });
      }

      const modal = new ModalBuilder().setCustomId('infraction_edit_modal').setTitle('Edit Staff Infraction');

      const infractionInput = new TextInputBuilder()
        .setCustomId('infraction').setLabel('Infraction Type').setStyle(TextInputStyle.Short)
        .setValue(record.infraction).setRequired(true);
      const durationInput = new TextInputBuilder()
        .setCustomId('durationOrRank').setLabel('Duration (Suspension) or New Rank (Demotion)').setStyle(TextInputStyle.Short)
        .setPlaceholder('10m, 3d, 1w for Suspension OR rank name for Demotion')
        .setValue(record.durationOrRank || '').setRequired(false);
      const reasonInput = new TextInputBuilder()
        .setCustomId('reason').setLabel('Reason').setStyle(TextInputStyle.Paragraph)
        .setValue(record.reason).setRequired(true);
      const appealableInput = new TextInputBuilder()
        .setCustomId('appealable').setLabel('Appealable').setStyle(TextInputStyle.Short)
        .setValue(record.appealable).setRequired(true);
      const notesInput = new TextInputBuilder()
        .setCustomId('notes').setLabel('Notes').setStyle(TextInputStyle.Paragraph)
        .setValue(record.notes || '').setRequired(false);

      modal.addComponents(
        new ActionRowBuilder().addComponents(infractionInput),
        new ActionRowBuilder().addComponents(durationInput),
        new ActionRowBuilder().addComponents(reasonInput),
        new ActionRowBuilder().addComponents(appealableInput),
        new ActionRowBuilder().addComponents(notesInput),
      );

      return interaction.showModal(modal);
    }

    if (interaction.customId === 'infraction_delete') {
      if (!hasRankOrHigher(interaction.member, config.managementRoleId)) {
        return interaction.reply({ content: 'You need to be Management or higher to revoke infractions.', flags: MessageFlags.Ephemeral });
      }

      const modal = new ModalBuilder().setCustomId('infraction_delete_modal').setTitle('Revoke Infraction');
      const reasonInput = new TextInputBuilder()
        .setCustomId('revokeReason').setLabel('Reason for Revoking').setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Enter the reason for revoking this infraction (optional)').setRequired(false);

      modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));
      return interaction.showModal(modal);
    }

    if (interaction.customId === 'suggestion_up' || interaction.customId === 'suggestion_down') {
      const direction = interaction.customId === 'suggestion_up' ? 'up' : 'down';
      const record = toggleSuggestionVote(interaction.message.id, interaction.user.id, direction);

      if (!record) {
        return interaction.reply({ content: 'This suggestion is no longer active.', flags: MessageFlags.Ephemeral });
      }

      await interaction.update({ components: buildSuggestionButtons(record) });
      return;
    }

    if (interaction.customId === 'suggestion_review') {
      if (!hasRankOrHigher(interaction.member, config.highRankRoleId)) {
        return interaction.reply({ content: 'You need to be High Rank/Internal Affairs or higher to review suggestions.', flags: MessageFlags.Ephemeral });
      }

      const record = getSuggestion(interaction.message.id);
      if (!record) {
        return interaction.reply({ content: "Couldn't find this suggestion's data.", flags: MessageFlags.Ephemeral });
      }
      if (record.reviewed) {
        return interaction.reply({ content: 'This suggestion has already been reviewed.', flags: MessageFlags.Ephemeral });
      }

      const modal = new ModalBuilder().setCustomId('suggestion_review_modal').setTitle('Review Suggestion');

      const resultInput = new TextInputBuilder()
        .setCustomId('result').setLabel('Result (Accepted / Denied / N/A)').setStyle(TextInputStyle.Short)
        .setPlaceholder('Accepted, Denied, or N/A').setRequired(true);
      const responseInput = new TextInputBuilder()
        .setCustomId('response').setLabel('Suggestion Response').setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Enter your response to this suggestion').setRequired(true);

      modal.addComponents(
        new ActionRowBuilder().addComponents(resultInput),
        new ActionRowBuilder().addComponents(responseInput),
      );

      return interaction.showModal(modal);
    }

    if (interaction.customId === 'ticket_close') {
      await interaction.reply('🔒 Closing this ticket in 5 seconds...');
      setTimeout(() => interaction.channel.delete().catch(() => {}), 5000);
      return;
    }
    return;
  }

  if (interaction.isStringSelectMenu()) {
    // customId looks like "ticket_reason_select:affairs" / ":general" / ":command"
    if (interaction.customId.startsWith('ticket_reason_select')) {
      const [, typeKey] = interaction.customId.split(':');
      const embed = buildReasonResponseEmbed(typeKey, interaction.values[0]);
      if (!embed) {
        return interaction.reply({ content: 'Unknown ticket reason.', flags: MessageFlags.Ephemeral });
      }
      return interaction.reply({ embeds: [embed] });
    }
    return;
  }

  if (interaction.isModalSubmit()) {
    if (interaction.customId === 'infraction_edit_modal') {
      const messageId = interaction.message.id;
      const updates = {
        infraction: interaction.fields.getTextInputValue('infraction'),
        durationOrRank: interaction.fields.getTextInputValue('durationOrRank'),
        reason: interaction.fields.getTextInputValue('reason'),
        appealable: interaction.fields.getTextInputValue('appealable'),
        notes: interaction.fields.getTextInputValue('notes'),
      };

      const record = updateInfraction(messageId, updates);
      if (!record) {
        return interaction.reply({ content: "Couldn't find this infraction's data to update.", flags: MessageFlags.Ephemeral });
      }

      await interaction.message.edit({ embeds: [buildInfractionEmbed(record)], components: buildInfractionButtons() });

      await interaction.message.reply({
        content: `<@${record.targetId}>, your infraction has been updated. [Click here](${interaction.message.url}) to view the updated infraction. <#${interaction.channel.id}>`,
      }).catch(() => {});

      await logInfractionAudit(interaction.guild, {
        type: 'Updated',
        record,
        actionByUser: interaction.user,
        originalMessage: interaction.message,
      });

      return interaction.reply({ content: 'Infraction updated.', flags: MessageFlags.Ephemeral });
    }

    if (interaction.customId === 'infraction_delete_modal') {
      const revokeReason = interaction.fields.getTextInputValue('revokeReason');
      const messageId = interaction.message.id;

      const record = updateInfraction(messageId, { revoked: true, revokeReason });
      if (!record) {
        return interaction.reply({ content: "Couldn't find this infraction's data to revoke.", flags: MessageFlags.Ephemeral });
      }

      await interaction.message.edit({ embeds: [buildInfractionEmbed(record)], components: buildInfractionButtons(true) });

      await interaction.message.reply({
        content: `<@${record.targetId}>, your infraction has been revoked. <#${interaction.channel.id}>`,
      }).catch(() => {});

      await logInfractionAudit(interaction.guild, {
        type: 'Revoked',
        record,
        actionByUser: interaction.user,
        originalMessage: interaction.message,
        reasonOverride: revokeReason || undefined,
      });

      return interaction.reply({
        content: `Infraction revoked${revokeReason ? ` — reason: ${revokeReason}` : ''}.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    if (interaction.customId === 'suggestion_review_modal') {
      const result = interaction.fields.getTextInputValue('result');
      const response = interaction.fields.getTextInputValue('response');
      const messageId = interaction.message.id;

      const record = markReviewed(messageId, { result, response, reviewerId: interaction.user.id });
      if (!record) {
        return interaction.reply({ content: "Couldn't find this suggestion's data.", flags: MessageFlags.Ephemeral });
      }

      // Voting is closed the moment a response is logged - buttons come off entirely.
      await interaction.message.edit({ embeds: [buildSuggestionEmbed(record)], components: buildSuggestionButtons(record) });

      return interaction.reply({ content: 'Suggestion reviewed.', flags: MessageFlags.Ephemeral });
    }
  }
});

client.once(Events.ClientReady, readyClient => {
  console.log(`${config.communityName} bot logged in as ${readyClient.user.tag}`);
  console.log(`Prefix: ${config.prefix}`);
  startCleanupInterval();

  // Anti-nuke needs to know every channel's category up front (so deleted ticket channels can be recognised).
  primeChannelCache(readyClient);
  console.log(config.securityDryRun
    ? '⚠️  SECURITY_DRY_RUN is ON — anti-raid/spam/nuke will only LOG what they would do. Set SECURITY_DRY_RUN=false in .env once tested.'
    : '🔴 SECURITY_DRY_RUN is OFF — anti-raid/spam/nuke will actively ban/kick.');

  if (config.erlcServerKey) {
    setInterval(async () => {
      const panels = getAllPanels();
      if (panels.size === 0) {
        try {
          const queue = await erlcClient.getQueue();
          if (Array.isArray(queue)) erlcStats.recordQueueSize(queue.length);
        } catch (err) {
          console.error('ERLC poll failed:', err.message);
        }
        return;
      }

      const counts = await fetchLiveCounts();
      const freshEmbed = buildSessionEmbed(counts);

      for (const [messageId, { channelId }] of panels) {
        try {
          const channel = await readyClient.channels.fetch(channelId);
          const message = await channel.messages.fetch(messageId);
          await message.edit({ embeds: [freshEmbed] });
        } catch (err) {
          console.error(`Couldn't update session panel ${messageId}, removing from tracking:`, err.message);
          removePanel(messageId);
        }
      }
    }, config.erlcPollIntervalMs);
  } else {
    console.warn('PRC_SERVER_KEY not set — ERLC polling disabled. /ssd and /ssu will show "?" for live stats.');
  }
});

client.login(config.token);
