import { Context } from '../../utils/context';
import { requireAuth } from '../../middleware/auth';
import User from '../../models/User';

export default {
  Query: {
    me: async (_: any, __: any, context: Context) => {
      requireAuth(context);
      
      const user = await User.findById(context.userId);
      if (!user) {
        throw new Error('User not found');
      }

      return {
        id: user._id.toString(),
        username: user.username,
        email: user.email,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      };
    },

    users: async (_: any, { search }: any, context: Context) => {
      requireAuth(context);

      const query: any = {
        _id: { $ne: context.userId },
      };

      if (search) {
        query.$or = [
          { username: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
        ];
      }

      const users = await User.find(query).limit(50).sort({ username: 1 });

      return users.map((user) => ({
        id: user._id.toString(),
        username: user.username,
        email: user.email,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      }));
    },
  },
};

