import type { JwtPayload } from 'jsonwebtoken';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload & {
        sub: string;
        email?: string;
        'cognito:username'?: string;
      };
    }
  }
}

export {};
