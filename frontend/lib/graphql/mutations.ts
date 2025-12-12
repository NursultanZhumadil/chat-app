import { gql } from '@apollo/client';

export const REGISTER = gql`
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      token
      user {
        id
        username
        email
      }
    }
  }
`;

export const LOGIN = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      token
      user {
        id
        username
        email
      }
    }
  }
`;

export const SEND_MESSAGE = gql`
  mutation SendMessage($input: SendMessageInput!) {
    sendMessage(input: $input) {
      id
      content
      imageUrl
      sender {
        id
        username
      }
      chatId
      createdAt
    }
  }
`;

export const START_DM = gql`
  mutation StartDM($userId: ID!) {
    startDM(userId: $userId) {
      id
      type
      participants {
        id
        username
      }
      createdAt
    }
  }
`;

export const CREATE_GROUP_CHAT = gql`
  mutation CreateGroupChat($input: CreateGroupChatInput!) {
    createGroupChat(input: $input) {
      id
      type
      name
      participants {
        id
        username
      }
      createdAt
    }
  }
`;

