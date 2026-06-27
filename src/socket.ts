import { createServer } from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import { config } from './config/index.js';

export const httpServer = createServer(app);

export const io = new Server(httpServer, {
  cors: {
    origin: config.cors.origins,
    credentials: true,
  },
});
