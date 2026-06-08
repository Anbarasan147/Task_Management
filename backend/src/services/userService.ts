import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { userRepository } from '../repositories/userRepository';
import { IUser } from '../models/User';

export interface AuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
  };
  token: string;
}

class UserService {
  private JWT_SECRET = process.env.JWT_SECRET || 'supersecret_jwt_key_12345';

  async register(userData: Partial<IUser>): Promise<AuthResponse> {
    if (!userData.email || !userData.password || !userData.name) {
      throw new Error('Name, email, and password are required.');
    }

    const existingUser = await userRepository.findByEmail(userData.email);
    if (existingUser) {
      const error: any = new Error('Email address is already in use.');
      error.statusCode = 400;
      throw error;
    }

    const hashedPassword = await bcrypt.hash(userData.password, 10);
    const user = await userRepository.create({
      name: userData.name,
      email: userData.email,
      password: hashedPassword
    });

    const token = this.generateToken(user);
    return {
      user: { id: user.id, name: user.name, email: user.email },
      token
    };
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const user = await userRepository.findByEmail(email);
    if (!user || !user.password) {
      const error: any = new Error('Invalid email or password.');
      error.statusCode = 401;
      throw error;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const error: any = new Error('Invalid email or password.');
      error.statusCode = 401;
      throw error;
    }

    const token = this.generateToken(user);
    return {
      user: { id: user.id, name: user.name, email: user.email },
      token
    };
  }

  async getMe(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) {
      const error: any = new Error('User not found.');
      error.statusCode = 404;
      throw error;
    }
    return user;
  }

  private generateToken(user: IUser): string {
    return jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      this.JWT_SECRET,
      { expiresIn: '7d' }
    );
  }
}

export const userService = new UserService();
export default userService;
