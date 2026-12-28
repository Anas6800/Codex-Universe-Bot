const getTimestamp = () => new Date().toISOString();

const formatMessage = (level, message) => `[${getTimestamp()}] [${level}] ${message}`;

const logger = {
  info(message, ...meta) {
    console.log(formatMessage('INFO', message), ...meta);
  },

  warn(message, ...meta) {
    console.warn(formatMessage('WARN', message), ...meta);
  },

  error(message, error) {
    if (error instanceof Error) {
      console.error(formatMessage('ERROR', `${message}: ${error.message}`));
      if (error.stack) {
        console.error(error.stack);
      }
      return;
    }

    if (error !== undefined) {
      console.error(formatMessage('ERROR', message), error);
      return;
    }

    console.error(formatMessage('ERROR', message));
  },

  debug(message, ...meta) {
    if (process.env.NODE_ENV === 'development') {
      console.debug(formatMessage('DEBUG', message), ...meta);
    }
  },
};

module.exports = logger;
