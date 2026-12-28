# Codex Universe Bot

Custom Discord bot for the **Codex Universe** Discord server, built with Node.js, `discord.js` v14, and MongoDB (`mongoose`).

## Project Structure

```text
├── .env                 # Your private environment variables (gitignored)
├── .env.example         # Safe template of required environment variables
├── .gitignore           # Prevents secrets and node_modules from being committed
├── package.json         # Project metadata, scripts, and dependencies
└── src/
    ├── index.js         # Main bot entry point
    ├── config/          # Environment loading and validation
    ├── database/        # MongoDB connection setup
    ├── handlers/        # Automatic command and event loaders
    ├── events/          # Discord gateway event listeners
    ├── commands/        # Slash commands (ready for future features)
    ├── models/          # Mongoose database schemas (ready for future features)
    └── utils/           # Shared utilities (structured logger)
```

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Open `.env` and fill in your credentials:
   - `DISCORD_TOKEN`: Bot token from the Discord Developer Portal (**Bot** tab).
   - `DISCORD_CLIENT_ID`: Your Discord Application ID.
   - `DISCORD_GUILD_ID`: Your Codex Universe server ID (optional, for fast guild slash command deployment).
   - `MONGODB_URI`: Your MongoDB connection string (local MongoDB or MongoDB Atlas).
3. Start the bot:
   ```bash
   npm start
   ```
   Or run with automatic restarts on file changes during development:
   ```bash
   npm run dev
   ```
