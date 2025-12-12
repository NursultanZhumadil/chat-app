import { gql } from '@apollo/client';

export const ME = gql`
  query Me {
    me {
      id
      username
      email
    }
  }
`;

export const USERS = gql`
  query Users($search: String) {
    users(search: $search) {
      id
      username
      email
    }
  }
`;

export const CHATS = gql`
  query Chats {
    chats {
      id
      type
      name
      participants {
        id
        username
      }
      lastMessage {
        id
        content
        imageUrl
        sender {
          id
          username
        }
        createdAt
      }
      updatedAt
    }
  }
`;

export const CHAT = gql`
  query Chat($chatId: ID!) {
    chat(chatId: $chatId) {
      id
      type
      name
      participants {
        id
        username
      }
      lastMessage {
        id
        content
        imageUrl
        sender {
          id
          username
        }
        createdAt
      }
    }
  }
`;

export const MESSAGES = gql`
  query Messages($chatId: ID!, $limit: Int, $offset: Int) {
    messages(chatId: $chatId, limit: $limit, offset: $offset) {
      id
      content
      imageUrl
      sender {
        id
        username
      }
      createdAt
    }
  }
`;

