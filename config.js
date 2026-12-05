require('dotenv').config();

const num = (value, fallback) => (Number(value) > 0 ? Number(value) : fallback);

module.exports = {
  // Core bot
  prefix: process.env.PREFIX || '-',
  token: process.env.DISCORD_TOKEN,
  clientId: process.env.CLIENT_ID,
  guildId: process.env.GUILD_ID,
  logChannelId: process.env.LOG_CHANNEL_ID || null,

  // Logging channels
  messageLogChannelId: process.env.MESSAGE_LOG_CHANNEL_ID || null,
  retirementLogChannelId: process.env.RETIREMENT_LOG_CHANNEL_ID || null,
  reinstatementLogChannelId: process.env.REINSTATEMENT_LOG_CHANNEL_ID || null,
  rpLogChannelId: process.env.RP_LOG_CHANNEL_ID || null,
  rpPermsChannelId: process.env.RP_PERMS_CHANNEL_ID || null,
  infractionLogChannelId: process.env.INFRACTION_LOG_CHANNEL_ID || null,
  infractionLogsAuditChannelId: process.env.INFRACTION_LOGS_CHANNEL_ID || null,
  infractionBannerUrl: process.env.INFRACTION_BANNER_URL || null,
  welcomeChannelId: process.env.WELCOME_CHANNEL_ID || null,
  joinLeaveLogChannelId: process.env.JOIN_LEAVE_LOG_CHANNEL_ID || null,
  sessionLogChannelId: process.env.SESSION_LOG_CHANNEL_ID || null,

  // Staff feedback + suggestions
  staffFeedbackChannelId: process.env.STAFF_FEEDBACK_CHANNEL_ID || null,
  feedbackBlacklistRoleId: process.env.FEEDBACK_BLACKLIST_ROLE_ID || null,
  suggestionsChannelId: process.env.SUGGESTIONS_CHANNEL_ID || null,
  suggestionBlacklistRoleId: process.env.SUGGESTION_BLACKLIST_ROLE_ID || null,
  staffSuggestionsChannelId: process.env.STAFF_SUGGESTIONS_CHANNEL_ID || null,

  // Ticket system (channels created by ticketbot.xyz under these categories)
  affairsTicketsCategoryId: process.env.AFFAIRS_TICKETS_CATEGORY_ID || null,
  generalTicketsCategoryId: process.env.GENERAL_TICKETS_CATEGORY_ID || null,
  commandTicketsCategoryId: process.env.COMMAND_TICKETS_CATEGORY_ID || null,

  // Staff review / application commands
  staffReviewChannelId: process.env.STAFF_REVIEW_CHANNEL_ID || null,
  supportTicketChannelId: process.env.SUPPORT_TICKET_CHANNEL_ID || null,
  traineeInfoChannelId: process.env.TRAINEE_INFO_CHANNEL_ID || null,
  applicationResultLogoUrl: process.env.APPLICATION_RESULT_LOGO_URL || null,
  applicationResultBannerUrl: process.env.APPLICATION_RESULT_BANNER_URL || null,

  // Rank gating - "X and above" checks compare against these roles' position
  juniorModRoleId: process.env.JUNIOR_MOD_ROLE_ID || null,
  highRankRoleId: process.env.HIGH_RANK_ROLE_ID || null,
  trainingTeamRoleId: process.env.TRAINING_TEAM_ROLE_ID || null,
  administrativeLeaveRoleId: process.env.ADMINISTRATIVE_LEAVE_ROLE_ID || null,
  managementRoleId: process.env.MANAGEMENT_ROLE_ID || null,

  // ERLC / PRC API
  erlcServerKey: process.env.PRC_SERVER_KEY ? process.env.PRC_SERVER_KEY.trim() : null,

  // Session commands
  sessionPingRoleId: process.env.SESSION_PING_ROLE_ID || null,
  serverName: process.env.SERVER_NAME || "Orange County Sheriff's Office",
  joinCode: process.env.JOIN_CODE || 'ocso',
  joinRequirements: process.env.JOIN_REQUIREMENTS || 'None',
  communityName: process.env.COMMUNITY_NAME || "Orange County Sheriff's Office",

  // Custom emoji mentions, e.g. <a:RedLoading:123456789012345678>
  emojiRedLoading: process.env.EMOJI_RED_LOADING || '🔴',
  emojiLoadingOnline: process.env.EMOJI_LOADING_ONLINE || '🟢',
  emojiFlorida: process.env.EMOJI_FLORIDA || '🐊',

  // How long (ms) deleted messages are kept for -snipe. 2 hours.
  snipeRetentionMs: 2 * 60 * 60 * 1000,

  // How often (ms) to poll the ERLC API for live queue/player stats. 1 minute.
  erlcPollIntervalMs: 60 * 1000,

  // ---------- SECURITY ----------
  // Security alerts go to this channel AND to logChannelId (if both are set).
  securityLogChannelId: process.env.SECURITY_LOG_CHANNEL_ID || null,

  // SAFETY SWITCH. While true, nobody gets banned/kicked - alerts only say what WOULD happen.
  securityDryRun: process.env.SECURITY_DRY_RUN !== 'false',

  // Users the security features never touch (the bot itself and the server owner are always exempt).
  securityExemptUserIds: (process.env.SECURITY_EXEMPT_USER_IDS || '')
    .split(',')
    .map(id => id.trim())
    .filter(Boolean),

  security: {
    raid: {
      joinThreshold: num(process.env.RAID_JOIN_THRESHOLD, 8),
      joinWindowMs: num(process.env.RAID_JOIN_WINDOW_SECONDS, 10) * 1000,
      raidModeMs: num(process.env.RAID_MODE_MINUTES, 5) * 60 * 1000,
      autoLockdown: process.env.RAID_AUTO_LOCKDOWN === 'true',
    },
    spam: {
      messageThreshold: num(process.env.SPAM_MESSAGE_THRESHOLD, 7),
      windowMs: num(process.env.SPAM_WINDOW_SECONDS, 5) * 1000,
      mentionThreshold: num(process.env.SPAM_MENTION_THRESHOLD, 5), // unique mentions in ONE message
      mentionWindowMs: 10 * 1000,
      mentionWindowTotal: 8, // unique mentions across the mention window
      deleteMessageSeconds: 60 * 60, // how much of the spammer's history gets wiped on ban (1 hour)
    },
    nuke: {
      windowMs: num(process.env.NUKE_WINDOW_SECONDS, 60) * 1000,
      ignoreBots: true, // other bots (ticketbot etc.) are never punished
      // The count at which the executor gets KICKED:
      roleDeleteTrigger: 4,    // more than 3 roles deleted
      channelTrigger: 3,       // more than 2 channels deleted or moved
      permChangeTrigger: 3,    // permissions changed on 3+ channels
    },
  },
};
