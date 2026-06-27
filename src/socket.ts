import { Server } from 'socket.io';
import { config } from './config/index.js';

export const io = new Server({
  cors: {
    origin: config.cors.origins,
    credentials: true,
  },
});
