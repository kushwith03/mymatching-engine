export class DatingChatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DatingChatError';
  }
}
