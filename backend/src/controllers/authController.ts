import { Request, Response, NextFunction } from 'express';
import { userService } from '../services/userService';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 Days
};

class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, email, password } = req.body;
      const data = await userService.register({ name, email, password });

      res.cookie('token', data.token, COOKIE_OPTIONS);
      return res.status(201).json({
        success: true,
        user: data.user,
        message: 'Registration successful.'
      });
    } catch (error) {
      return next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      const data = await userService.login(email, password);

      res.cookie('token', data.token, COOKIE_OPTIONS);
      return res.status(200).json({
        success: true,
        user: data.user,
        message: 'Login successful.'
      });
    } catch (error) {
      return next(error);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
      });
      return res.status(200).json({
        success: true,
        message: 'Logout successful.'
      });
    } catch (error) {
      return next(error);
    }
  }

  async getMe(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, message: 'Not authenticated.' });
      }

      const user = await userService.getMe(userId);
      return res.status(200).json({
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email
        }
      });
    } catch (error) {
      return next(error);
    }
  }
}

export const authController = new AuthController();
export default authController;
