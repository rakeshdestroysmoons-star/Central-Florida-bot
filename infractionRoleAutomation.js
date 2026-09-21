const config = require('../config');

function findRoleByName(guild, name) {
  if (!name) return null;
  const lower = name.toLowerCase();
  return guild.roles.cache.find(r => r.name.toLowerCase() === lower)
    ?? guild.roles.cache.find(r => r.name.toLowerCase().includes(lower))
    ?? null;
}

async function applyInfractionRoleChanges(member, { infraction, durationOrRank }) {
  const guild = member.guild;
  const notes = [];
  const botHighest = guild.members.me.roles.highest;

  if (infraction === 'Termination' || infraction === 'Suspension') {
    const staffTeamRole = guild.roles.cache.get(config.juniorModRoleId);

    if (!staffTeamRole) {
      notes.push('⚠️ JUNIOR_MOD_ROLE_ID (Staff Team) is not set/found — skipped automatic role removal.');
    } else {
      const rolesToRemove = member.roles.cache.filter(r =>
        r.id !== guild.id &&
        !r.managed &&
        r.position >= staffTeamRole.position &&
        r.position < botHighest.position,
      );

      if (rolesToRemove.size) {
        await member.roles.remove(rolesToRemove, `${infraction} — automatic role removal`)
          .then(() => notes.push(`Removed ${rolesToRemove.size} role(s) at/above Staff Team.`))
          .catch(err => notes.push(`⚠️ Failed to remove roles: ${err.message}`));
      } else {
        notes.push('No roles at/above Staff Team to remove.');
      }
    }

    if (infraction === 'Suspension') {
      const leaveRole = config.administrativeLeaveRoleId
        ? guild.roles.cache.get(config.administrativeLeaveRoleId)
        : findRoleByName(guild, 'administrative leave');

      if (leaveRole) {
        await member.roles.add(leaveRole, 'Suspension — administrative leave')
          .then(() => notes.push(`Added ${leaveRole.name}.`))
          .catch(err => notes.push(`⚠️ Failed to add ${leaveRole.name}: ${err.message}`));
      } else {
        notes.push('⚠️ Administrative Leave role not found — set ADMINISTRATIVE_LEAVE_ROLE_ID or create a role named "Administrative Leave".');
      }
    }
  }

  if (infraction === 'Training Team Termination') {
    const trainingRole = config.trainingTeamRoleId
      ? guild.roles.cache.get(config.trainingTeamRoleId)
      : findRoleByName(guild, 'training team');

    if (trainingRole) {
      await member.roles.remove(trainingRole, 'Training Team Termination')
        .then(() => notes.push(`Removed ${trainingRole.name}.`))
        .catch(err => notes.push(`⚠️ Failed to remove ${trainingRole.name}: ${err.message}`));
    } else {
      notes.push('⚠️ Training Team role not found — set TRAINING_TEAM_ROLE_ID or create a role named "Training Team".');
    }
  }

  if (infraction === 'Demotion') {
    if (!durationOrRank) {
      notes.push('Demotion selected but no new rank was provided — skipped automatic role change.');
      return notes;
    }

    const newRankRole = findRoleByName(guild, durationOrRank);
    if (!newRankRole) {
      notes.push(`⚠️ Couldn't find a role matching "${durationOrRank}" — skipped automatic role change.`);
      return notes;
    }

    if (newRankRole.position >= botHighest.position) {
      notes.push(`⚠️ "${newRankRole.name}" is at or above my own highest role — can't assign it.`);
      return notes;
    }

    const rolesToRemove = member.roles.cache.filter(r =>
      r.id !== guild.id &&
      !r.managed &&
      r.id !== newRankRole.id &&
      r.position > newRankRole.position &&
      r.position < botHighest.position,
    );

    if (rolesToRemove.size) {
      await member.roles.remove(rolesToRemove, `Demotion to ${newRankRole.name}`).catch(err => notes.push(`⚠️ Failed to remove higher roles: ${err.message}`));
    }

    if (!member.roles.cache.has(newRankRole.id)) {
      await member.roles.add(newRankRole, `Demotion to ${newRankRole.name}`).catch(err => notes.push(`⚠️ Failed to add ${newRankRole.name}: ${err.message}`));
    }

    notes.push(`Demoted to ${newRankRole.name} (removed ${rolesToRemove.size} higher role(s)).`);
  }

  return notes;
}

module.exports = { applyInfractionRoleChanges };