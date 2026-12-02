import type { Request } from 'express';

export interface AuthenticatedUser {
  id: string;
  countryCode: string;
  status: string;
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}