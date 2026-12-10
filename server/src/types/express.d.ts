import type { UserRecord } from '../db/index.js';

declare global {
  namespace Express {
    interface Request {
      user?: UserRecord;
      sessionToken?: string;
      authSource?: 'cookie' | 'bearer';
    }
  }
}

export {};
