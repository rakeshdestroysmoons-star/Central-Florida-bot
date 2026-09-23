function hasRankOrHigher(member, thresholdRoleId) {
  if (!thresholdRoleId) return false;

  const thresholdRole = member.guild.roles.cache.get(thresholdRoleId);
  if (!thresholdRole) {
    console.warn(`Rank check failed: role ID ${thresholdRoleId} not found in this server.`);
    return false;
  }

  return member.roles.highest.position >= thresholdRole.position;
}

module.exports = { hasRankOrHigher };
