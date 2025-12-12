import { PubSub } from 'graphql-subscriptions';
import { Context } from '../../utils/context';
import { requireAuth } from '../../middleware/auth';
import userResolvers from './user';
import chatResolvers from './chat';
import messageResolvers from './message';
import authResolvers from './auth';

export const pubsub = new PubSub();

export const resolvers = {
  Query: {
    ...userResolvers.Query,
    ...chatResolvers.Query,
    ...messageResolvers.Query,
  },
  Mutation: {
    ...authResolvers.Mutation,
    ...chatResolvers.Mutation,
    ...messageResolvers.Mutation,
  },
  Subscription: {
    ...messageResolvers.Subscription,
    ...chatResolvers.Subscription,
  },
  Chat: {
    ...chatResolvers.Chat,
  },
  Message: {
    ...messageResolvers.Message,
  },
};

export { requireAuth };

