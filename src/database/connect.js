const dns = require('node:dns');
const mongoose = require('mongoose');
const logger = require('../utils/logger');

let listenersRegistered = false;

function registerDatabaseListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    logger.info('MongoDB connection established.');
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected.');
  });

  mongoose.connection.on('error', (error) => {
    logger.error('MongoDB connection error', error);
  });
}

async function connectDatabase(uri) {
  if (!uri) {
    logger.warn('MONGODB_URI is not set in .env — skipping database connection for now.');
    return false;
  }

  registerDatabaseListeners();

  try {
    await mongoose.connect(uri);
    return true;
  } catch (error) {
    if (error?.syscall === 'querySrv' && error?.code === 'ECONNREFUSED') {
      logger.warn('Local DNS refused MongoDB SRV lookup; retrying with public DNS (1.1.1.1, 8.8.8.8)...');
      dns.setServers(['1.1.1.1', '8.8.8.8']);
      try {
        await mongoose.connect(uri);
        return true;
      } catch (retryError) {
        logger.error('Failed to connect to MongoDB after DNS fallback', retryError);
        throw retryError;
      }
    }

    logger.error('Failed to connect to MongoDB', error);
    throw error;
  }
}

async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    logger.info('MongoDB connection closed cleanly.');
  }
}

module.exports = { connectDatabase, disconnectDatabase };
