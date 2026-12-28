const dotenv = require('dotenv');

dotenv.config({ quiet: true });

const env = {
  discordToken: process.env.DISCORD_TOKEN?.trim() || '',
  discordClientId: process.env.DISCORD_CLIENT_ID?.trim() || '',
  discordGuildId: process.env.DISCORD_GUILD_ID?.trim() || '',
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  nodeEnv: process.env.NODE_ENV?.trim() || 'development',
};

function validateEnv() {
  const missing = [];

  if (!env.discordToken) {
    missing.push('DISCORD_TOKEN');
  }

  return {
    isValid: missing.length === 0,
    missing,
  };
}

module.exports = { env, validateEnv };
