import { User, IUser } from '../models/User';

class UserRepository {
  async findByEmail(email: string) {
    return User.findOne({ email: email.toLowerCase() });
  }

  async findById(id: string) {
    return User.findById(id).select('-password');
  }

  async create(userData: Partial<IUser>) {
    return User.create(userData);
  }
}

export const userRepository = new UserRepository();
export default userRepository;
