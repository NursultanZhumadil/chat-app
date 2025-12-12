import { JWTPayload, verifyToken } from './auth';

export interface Context {
  userId?: string;
  email?: string;
}

export const getContext = (req: any): Context => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {};
  }

  try {
    const token = authHeader.substring(7);
    const payload = verifyToken(token);
    return {
      userId: payload.userId,
      email: payload.email,
    };
  } catch (error) {
    return {};
  }
};

