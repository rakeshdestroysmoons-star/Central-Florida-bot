require('dotenv').config();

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
  managementTicketsCategoryId: process.env.MANAGEMENT_TICKETS_CATEGORY_ID || null,
  generalTicketsCategoryId: process.env.GENERAL_TICKETS_CATEGORY_ID || null,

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
  serverName: process.env.SERVER_NAME || 'Florida State Roleplay',
  joinCode: process.env.JOIN_CODE || 'florida',
  joinRequirements: process.env.JOIN_REQUIREMENTS || 'None',
  communityName: process.env.COMMUNITY_NAME || 'Florida State Roleplay',

  // Custom emoji mentions, e.g. <a:RedLoading:123456789012345678>
  emojiRedLoading: process.env.EMOJI_RED_LOADING || '🔴',
  emojiLoadingOnline: process.env.EMOJI_LOADING_ONLINE || '🟢',
  emojiFlorida: process.env.EMOJI_FLORIDA || '🐊',

  // How long (ms) deleted messages are kept for -snipe. 2 hours.
  snipeRetentionMs: 2 * 60 * 60 * 1000,

  // How often (ms) to poll the ERLC API for live queue/player stats. 1 minute.
  erlcPollIntervalMs: 60 * 1000,
};
