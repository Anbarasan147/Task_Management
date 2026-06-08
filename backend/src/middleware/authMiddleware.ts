import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Extend Express Request interface locally to support custom user details
export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
  };
}

/**
 * Authentication check middleware
 */
export const authMiddleware = (
  req: AuthenticatedRequest, 
  res: Response, 
  next: NextFunction
) => {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access Denied: Session token not provided.'
    });
  }

  try {
    const secret = process.env.JWT_SECRET || 'supersecret_jwt_key_12345';
    const decoded = jwt.verify(token, secret) as { id: string; email: string; name: string };
    
    req.user = decoded;
    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Access Denied: Session token is invalid or expired.'
    });
  }
};

export default authMiddleware;
