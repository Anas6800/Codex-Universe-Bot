const fs = require('node:fs');
const path = require('node:path');
const logger = require('../utils/logger');

function loadEvents(client) {
  const eventsPath = path.join(__dirname, '..', 'events');
  if (!fs.existsSync(eventsPath)) {
    logger.warn('Events directory not found.');
    return;
  }

  const eventFiles = fs
    .readdirSync(eventsPath)
    .filter((file) => file.endsWith('.js'));

  let loadedCount = 0;

  for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);

    try {
      const event = require(filePath);

      if (!event?.name || typeof event.execute !== 'function') {
        logger.warn(`Skipping invalid event file (missing "name" or "execute"): ${file}`);
        continue;
      }

      const wrappedExecute = async (...args) => {
        try {
          await event.execute(...args);
        } catch (error) {
          logger.error(`Error while handling event "${event.name}"`, error);
        }
      };

      if (event.once) {
        client.once(event.name, wrappedExecute);
      } else {
        client.on(event.name, wrappedExecute);
      }

      loadedCount += 1;
    } catch (error) {
      logger.error(`Failed to load event file "${file}"`, error);
    }
  }

  logger.info(`Loaded ${loadedCount} event(s).`);
}

module.exports = { loadEvents };
