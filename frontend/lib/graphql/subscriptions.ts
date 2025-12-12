import { gql } from '@apollo/client';

export const MESSAGE_ADDED = gql`
  subscription MessageAdded($chatId: ID!) {
    messageAdded(chatId: $chatId) {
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

export const CHAT_UPDATED = gql`
  subscription ChatUpdated {
    chatUpdated {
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

