import { gql } from 'graphql-tag';

export const typeDefs = gql`
  type User {
    id: ID!
    username: String!
    email: String!
    createdAt: String!
    updatedAt: String!
  }

  type Message {
    id: ID!
    sender: User!
    content: String
    imageUrl: String
    chatId: ID!
    createdAt: String!
    updatedAt: String!
  }

  type Chat {
    id: ID!
    type: ChatType!
    name: String
    participants: [User!]!
    lastMessage: Message
    createdAt: String!
    updatedAt: String!
  }

  enum ChatType {
    DM
    GROUP
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  input RegisterInput {
    username: String!
    email: String!
    password: String!
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input CreateGroupChatInput {
    name: String!
    participantIds: [ID!]!
  }

  input SendMessageInput {
    chatId: ID!
    content: String
    imageUrl: String
  }

  type Query {
    me: User
    users(search: String): [User!]!
    chats: [Chat!]!
    chat(chatId: ID!): Chat
    messages(chatId: ID!, limit: Int, offset: Int): [Message!]!
  }

  type Mutation {
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!
    createGroupChat(input: CreateGroupChatInput!): Chat!
    sendMessage(input: SendMessageInput!): Message!
    startDM(userId: ID!): Chat!
  }

  type Subscription {
    messageAdded(chatId: ID!): Message!
    chatUpdated: Chat!
  }
`;

