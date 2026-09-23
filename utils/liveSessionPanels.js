const activePanels = new Map();

function addPanel(messageId, { channelId, guildId }) {
  activePanels.set(messageId, { channelId, guildId });
}

function removePanel(messageId) {
  activePanels.delete(messageId);
}

function getAllPanels() {
  return activePanels;
}

function clearAllPanels() {
  activePanels.clear();
}

module.exports = { addPanel, removePanel, getAllPanels, clearAllPanels };
