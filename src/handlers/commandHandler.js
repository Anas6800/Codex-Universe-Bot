const fs = require('node:fs');
const path = require('node:path');
const logger = require('../utils/logger');

function getCommandFiles(dirPath) {
  if (!fs.existsSync(dirPath)) return [];

  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...getCommandFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(fullPath);
    }
  }

  return files;
}

function loadCommands(client) {
  const commandsPath = path.join(__dirname, '..', 'commands');
  const commandFiles = getCommandFiles(commandsPath);

  let loadedCount = 0;

  for (const filePath of commandFiles) {
    try {
      const command = require(filePath);

      if (!command?.data?.name || typeof command.execute !== 'function') {
        logger.warn(`Skipping invalid command file (missing "data.name" or "execute"): ${filePath}`);
        continue;
      }

      client.commands.set(command.data.name, command);
      loadedCount += 1;
    } catch (error) {
      logger.error(`Failed to load command at ${filePath}`, error);
    }
  }

  logger.info(`Loaded ${loadedCount} command(s).`);
}

module.exports = { loadCommands };
