import winston from 'winston';

const isDevelopment = process.env.NODE_ENV === 'development';

const logger = winston.createLogger({
  level: isDevelopment ? 'debug' : 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    isDevelopment 
      ? winston.format.colorize() 
      : winston.format.uncolorize(),
    isDevelopment 
      ? winston.format.simple() 
      : winston.format.json()
  ),
  transports: [
    new winston.transports.Console()
  ],
});

export default logger;
