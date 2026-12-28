const { Events } = require('discord.js');
const logger = require('../utils/logger');

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute(readyClient) {
    logger.info(`Codex Universe Bot is online as ${readyClient.user.tag}.`);
    logger.info(`Connected to ${readyClient.guilds.cache.size} server(s).`);
  },
};
