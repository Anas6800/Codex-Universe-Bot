const fs = require('node:fs');
const path = require('node:path');
const { REST, Routes } = require('discord.js');
const { env } = require('./config/env');
const logger = require('./utils/logger');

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

async function deployCommands() {
  if (!env.discordToken || !env.discordClientId) {
    logger.error('Missing DISCORD_TOKEN or DISCORD_CLIENT_ID in .env.');
    process.exit(1);
  }

  const commandsPath = path.join(__dirname, 'commands');
  const commandFiles = getCommandFiles(commandsPath);
  const commands = [];

  for (const filePath of commandFiles) {
    const command = require(filePath);
    if (command?.data?.toJSON) {
      commands.push(command.data.toJSON());
    } else {
      logger.warn(`Skipping invalid command file: ${filePath}`);
    }
  }

  const rest = new REST().setToken(env.discordToken);
  const deployGlobal = process.argv.includes('--global') || !env.discordGuildId;

  try {
    if (deployGlobal) {
      logger.info(`Deploying ${commands.length} global slash command(s)...`);
      await rest.put(Routes.applicationCommands(env.discordClientId), {
        body: commands,
      });
      logger.info('Successfully deployed global slash commands.');
    } else {
      logger.info(
        `Deploying ${commands.length} guild slash command(s) to server ${env.discordGuildId}...`
      );
      await rest.put(
        Routes.applicationGuildCommands(env.discordClientId, env.discordGuildId),
        { body: commands }
      );
      logger.info(
        `Successfully deployed slash commands: ${commands.map((c) => `/${c.name}`).join(', ')}`
      );
    }
  } catch (error) {
    logger.error('Failed to deploy slash commands', error);
    process.exit(1);
  }
}

deployCommands();
