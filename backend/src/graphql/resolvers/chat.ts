import { Context } from '../../utils/context';
import { requireAuth } from '../../middleware/auth';
import Chat, { ChatType } from '../../models/Chat';
import Message from '../../models/Message';
import User from '../../models/User';
import { pubsub } from './index';

export default {
  Query: {
    chats: async (_: any, __: any, context: Context) => {
      requireAuth(context);

      const chats = await Chat.find({
        participants: context.userId,
      })
        .populate('participants')
        .sort({ updatedAt: -1 });

      // Get last message for each chat
      const chatsWithLastMessage = await Promise.all(
        chats.map(async (chat) => {
          const lastMessage = await Message.findOne({ chatId: chat._id })
            .populate('sender')
            .sort({ createdAt: -1 })
            .limit(1);

          return {
            id: chat._id.toString(),
            type: chat.type,
            name: chat.name,
            participants: chat.participants.map((p: any) => ({
              id: p._id.toString(),
              username: p.username,
              email: p.email,
              createdAt: p.createdAt.toISOString(),
              updatedAt: p.updatedAt.toISOString(),
            })),
            lastMessage: lastMessage
              ? {
                  id: lastMessage._id.toString(),
                  sender: {
                    id: lastMessage.sender._id.toString(),
                    username: (lastMessage.sender as any).username,
                    email: (lastMessage.sender as any).email,
                    createdAt: (lastMessage.sender as any).createdAt.toISOString(),
                    updatedAt: (lastMessage.sender as any).updatedAt.toISOString(),
                  },
                  content: lastMessage.content,
                  imageUrl: lastMessage.imageUrl,
                  chatId: lastMessage.chatId.toString(),
                  createdAt: lastMessage.createdAt.toISOString(),
                  updatedAt: lastMessage.updatedAt.toISOString(),
                }
              : null,
            createdAt: chat.createdAt.toISOString(),
            updatedAt: chat.updatedAt.toISOString(),
          };
        })
      );

      return chatsWithLastMessage;
    },

    chat: async (_: any, { chatId }: any, context: Context) => {
      requireAuth(context);

      const chat = await Chat.findOne({
        _id: chatId,
        participants: context.userId,
      }).populate('participants');

      if (!chat) {
        throw new Error('Chat not found or access denied');
      }

      const lastMessage = await Message.findOne({ chatId: chat._id })
        .populate('sender')
        .sort({ createdAt: -1 })
        .limit(1);

      return {
        id: chat._id.toString(),
        type: chat.type,
        name: chat.name,
        participants: chat.participants.map((p: any) => ({
          id: p._id.toString(),
          username: p.username,
          email: p.email,
          createdAt: p.createdAt.toISOString(),
          updatedAt: p.updatedAt.toISOString(),
        })),
        lastMessage: lastMessage
          ? {
              id: lastMessage._id.toString(),
              sender: {
                id: lastMessage.sender._id.toString(),
                username: (lastMessage.sender as any).username,
                email: (lastMessage.sender as any).email,
                createdAt: (lastMessage.sender as any).createdAt.toISOString(),
                updatedAt: (lastMessage.sender as any).updatedAt.toISOString(),
              },
              content: lastMessage.content,
              imageUrl: lastMessage.imageUrl,
              chatId: lastMessage.chatId.toString(),
              createdAt: lastMessage.createdAt.toISOString(),
              updatedAt: lastMessage.updatedAt.toISOString(),
            }
          : null,
        createdAt: chat.createdAt.toISOString(),
        updatedAt: chat.updatedAt.toISOString(),
      };
    },
  },

  Mutation: {
    startDM: async (_: any, { userId }: any, context: Context) => {
      requireAuth(context);

      if (userId === context.userId) {
        throw new Error('Cannot start DM with yourself');
      }

      // Check if DM already exists
      const existingChat = await Chat.findOne({
        type: ChatType.DM,
        participants: { $all: [context.userId, userId], $size: 2 },
      }).populate('participants');

      if (existingChat) {
        return {
          id: existingChat._id.toString(),
          type: existingChat.type,
          name: existingChat.name,
          participants: existingChat.participants.map((p: any) => ({
            id: p._id.toString(),
            username: p.username,
            email: p.email,
            createdAt: p.createdAt.toISOString(),
            updatedAt: p.updatedAt.toISOString(),
          })),
          lastMessage: null,
          createdAt: existingChat.createdAt.toISOString(),
          updatedAt: existingChat.updatedAt.toISOString(),
        };
      }

      // Create new DM
      const chat = new Chat({
        type: ChatType.DM,
        participants: [context.userId, userId],
      });

      await chat.save();
      await chat.populate('participants');

      return {
        id: chat._id.toString(),
        type: chat.type,
        name: chat.name,
        participants: chat.participants.map((p: any) => ({
          id: p._id.toString(),
          username: p.username,
          email: p.email,
          createdAt: p.createdAt.toISOString(),
          updatedAt: p.updatedAt.toISOString(),
        })),
        lastMessage: null,
        createdAt: chat.createdAt.toISOString(),
        updatedAt: chat.updatedAt.toISOString(),
      };
    },

    createGroupChat: async (_: any, { input }: any, context: Context) => {
      requireAuth(context);

      const { name, participantIds } = input;

      // Check minimum participants (including current user)
      const allParticipants = [...new Set([context.userId, ...participantIds])];
      if (allParticipants.length < 3) {
        throw new Error('Group chat must have at least 3 participants');
      }

      // Verify all participant IDs are valid users
      const users = await User.find({
        _id: { $in: allParticipants },
      });

      if (users.length !== allParticipants.length) {
        throw new Error('One or more participants not found');
      }

      const chat = new Chat({
        type: ChatType.GROUP,
        name,
        participants: allParticipants,
      });

      await chat.save();
      await chat.populate('participants');

      pubsub.publish('CHAT_UPDATED', {
        chatUpdated: {
          id: chat._id.toString(),
          type: chat.type,
          name: chat.name,
          participants: chat.participants.map((p: any) => ({
            id: p._id.toString(),
            username: p.username,
            email: p.email,
            createdAt: p.createdAt.toISOString(),
            updatedAt: p.updatedAt.toISOString(),
          })),
          lastMessage: null,
          createdAt: chat.createdAt.toISOString(),
          updatedAt: chat.updatedAt.toISOString(),
        },
      });

      return {
        id: chat._id.toString(),
        type: chat.type,
        name: chat.name,
        participants: chat.participants.map((p: any) => ({
          id: p._id.toString(),
          username: p.username,
          email: p.email,
          createdAt: p.createdAt.toISOString(),
          updatedAt: p.updatedAt.toISOString(),
        })),
        lastMessage: null,
        createdAt: chat.createdAt.toISOString(),
        updatedAt: chat.updatedAt.toISOString(),
      };
    },
  },

  Subscription: {
    chatUpdated: {
      subscribe: () => pubsub.asyncIterator(['CHAT_UPDATED']),
    },
  },

  Chat: {
    lastMessage: async (parent: any) => {
      const lastMessage = await Message.findOne({ chatId: parent.id })
        .populate('sender')
        .sort({ createdAt: -1 })
        .limit(1);

      if (!lastMessage) return null;

      return {
        id: lastMessage._id.toString(),
        sender: {
          id: lastMessage.sender._id.toString(),
          username: (lastMessage.sender as any).username,
          email: (lastMessage.sender as any).email,
          createdAt: (lastMessage.sender as any).createdAt.toISOString(),
          updatedAt: (lastMessage.sender as any).updatedAt.toISOString(),
        },
        content: lastMessage.content,
        imageUrl: lastMessage.imageUrl,
        chatId: lastMessage.chatId.toString(),
        createdAt: lastMessage.createdAt.toISOString(),
        updatedAt: lastMessage.updatedAt.toISOString(),
      };
    },
  },
};

