const { Client, Collection, Events, GatewayIntentBits } = require('discord.js');
const { env, validateEnv } = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./database/connect');
const { loadCommands } = require('./handlers/commandHandler');
const { loadEvents } = require('./handlers/eventHandler');
const logger = require('./utils/logger');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
  ],
});

client.commands = new Collection();

client.on(Events.Error, (error) => {
  logger.error('Discord client error', error);
});

client.on(Events.Warn, (warning) => {
  logger.warn(`Discord client warning: ${warning}`);
});

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info(`Received ${signal}. Shutting down Codex Universe Bot...`);

  try {
    client.destroy();
    await disconnectDatabase();
    logger.info('Shutdown complete.');
    process.exit(0);
  } catch (error) {
    logger.error('Error during shutdown', error);
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection', reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', error);
  shutdown('uncaughtException');
});

async function start() {
  logger.info(`Starting Codex Universe Bot (${env.nodeEnv} mode)...`);

  loadCommands(client);
  loadEvents(client);

  const envCheck = validateEnv();
  if (!envCheck.isValid) {
    logger.error(
      `Missing required environment variable(s): ${envCheck.missing.join(', ')}. ` +
      'Please update your .env file before starting the bot.'
    );
    process.exit(1);
  }

  try {
    await connectDatabase(env.mongodbUri);
    await client.login(env.discordToken);
  } catch (error) {
    if (error?.message?.includes('Used disallowed intents')) {
      logger.error(
        'Startup failed: "Server Members Intent" is disabled in the Discord Developer Portal. ' +
        'Enable it under Bot → Privileged Gateway Intents → Server Members Intent, then restart.'
      );
    } else {
      logger.error('Startup failed', error);
    }
    await disconnectDatabase();
    process.exit(1);
  }
}

start();
