import { Context } from '../utils/context';
import { AuthenticationError } from 'apollo-server-express';

export const requireAuth = (context: Context): void => {
  if (!context.userId) {
    throw new AuthenticationError('Authentication required');
  }
};

