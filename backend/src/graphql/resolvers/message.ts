import { Context } from '../../utils/context';
import { requireAuth } from '../../middleware/auth';
import Message from '../../models/Message';
import Chat from '../../models/Chat';
import { pubsub } from './index';

export default {
  Query: {
    messages: async (_: any, { chatId, limit = 50, offset = 0 }: any, context: Context) => {
      requireAuth(context);

      // Verify user is participant
      const chat = await Chat.findOne({
        _id: chatId,
        participants: context.userId,
      });

      if (!chat) {
        throw new Error('Chat not found or access denied');
      }

      const messages = await Message.find({ chatId })
        .populate('sender')
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(offset);

      return messages
        .reverse()
        .map((message) => ({
          id: message._id.toString(),
          sender: {
            id: message.sender._id.toString(),
            username: (message.sender as any).username,
            email: (message.sender as any).email,
            createdAt: (message.sender as any).createdAt.toISOString(),
            updatedAt: (message.sender as any).updatedAt.toISOString(),
          },
          content: message.content,
          imageUrl: message.imageUrl,
          chatId: message.chatId.toString(),
          createdAt: message.createdAt.toISOString(),
          updatedAt: message.updatedAt.toISOString(),
        }));
    },
  },

  Mutation: {
    sendMessage: async (_: any, { input }: any, context: Context) => {
      requireAuth(context);

      const { chatId, content, imageUrl } = input;

      if (!content && !imageUrl) {
        throw new Error('Message must have content or image');
      }

      // Verify user is participant
      const chat = await Chat.findOne({
        _id: chatId,
        participants: context.userId,
      });

      if (!chat) {
        throw new Error('Chat not found or access denied');
      }

      const message = new Message({
        sender: context.userId,
        content,
        imageUrl,
        chatId,
      });

      await message.save();
      await message.populate('sender');

      // Update chat's updatedAt
      chat.updatedAt = new Date();
      await chat.save();

      const messageData = {
        id: message._id.toString(),
        sender: {
          id: message.sender._id.toString(),
          username: (message.sender as any).username,
          email: (message.sender as any).email,
          createdAt: (message.sender as any).createdAt.toISOString(),
          updatedAt: (message.sender as any).updatedAt.toISOString(),
        },
        content: message.content,
        imageUrl: message.imageUrl,
        chatId: message.chatId.toString(),
        createdAt: message.createdAt.toISOString(),
        updatedAt: message.updatedAt.toISOString(),
      };

      // Publish to subscription
      pubsub.publish(`MESSAGE_ADDED_${chatId}`, {
        messageAdded: messageData,
      });

      return messageData;
    },
  },

  Subscription: {
    messageAdded: {
      subscribe: (_: any, { chatId }: any, context: Context) => {
        requireAuth(context);

        // In a real app, you should verify the user is a participant
        // For simplicity, we'll do a basic check
        return pubsub.asyncIterator(`MESSAGE_ADDED_${chatId}`);
      },
    },
  },

  Message: {
    sender: async (parent: any) => {
      // This is already populated in queries/mutations
      if (parent.sender && typeof parent.sender === 'object') {
        return parent.sender;
      }
      
      // Fallback: populate if not already done
      const message = await Message.findById(parent.id).populate('sender');
      if (!message) return null;

      return {
        id: message.sender._id.toString(),
        username: (message.sender as any).username,
        email: (message.sender as any).email,
        createdAt: (message.sender as any).createdAt.toISOString(),
        updatedAt: (message.sender as any).updatedAt.toISOString(),
      };
    },
  },
};

