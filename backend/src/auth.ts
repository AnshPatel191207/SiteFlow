import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AuthUser, Role } from './types';

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

export function signJWT(user: AuthUser): string {
  return jwt.sign(user, SECRET, { expiresIn: '7d' });
}

export function verifyJWT(token: string): AuthUser | null {
  try {
    const decoded = jwt.verify(token, SECRET) as AuthUser & { iat: number; exp: number };
    return { id: decoded.id, name: decoded.name, email: decoded.email, role: decoded.role };
  } catch {
    return null;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const user = token ? verifyJWT(token) : null;
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  req.user = user;
  next();
}

// owner can do anything; otherwise the role must be in the allowed list
export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    if (user.role === 'owner' || roles.includes(user.role)) {
      next();
      return;
    }
    res.status(403).json({ error: `Forbidden: requires one of [${roles.join(', ')}]` });
  };
}
