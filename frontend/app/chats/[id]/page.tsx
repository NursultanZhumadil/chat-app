'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useSubscription } from '@apollo/client';
import Link from 'next/link';
import { CHAT, MESSAGES, ME } from '@/lib/graphql/queries';
import { SEND_MESSAGE } from '@/lib/graphql/mutations';
import { MESSAGE_ADDED } from '@/lib/graphql/subscriptions';
import { format } from 'date-fns';

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const chatId = params.id as string;
  const [message, setMessage] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: meData } = useQuery(ME);
  const { data: chatData, loading: chatLoading } = useQuery(CHAT, {
    variables: { chatId },
  });

  const { data: messagesData, loading: messagesLoading, fetchMore } = useQuery(MESSAGES, {
    variables: { chatId, limit: 50 },
  });

  const [sendMessage, { loading: sending }] = useMutation(SEND_MESSAGE, {
    refetchQueries: [{ query: CHAT, variables: { chatId } }],
    update: (cache, { data }) => {
      if (data?.sendMessage) {
        // Update messages cache
        const existingMessages = cache.readQuery({
          query: MESSAGES,
          variables: { chatId, limit: 50 },
        }) as any;

        if (existingMessages) {
          cache.writeQuery({
            query: MESSAGES,
            variables: { chatId, limit: 50 },
            data: {
              messages: [...existingMessages.messages, data.sendMessage],
            },
          });
        }
      }
    },
  });

  // Subscribe to new messages
  const { data: subscriptionData } = useSubscription(MESSAGE_ADDED, {
    variables: { chatId },
    skip: !chatId,
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messagesData, subscriptionData]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('image/')) {
        setImageFile(file);
        const reader = new FileReader();
        reader.onloadend = () => {
          setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        alert('Please select an image file');
      }
    }
  };

  const uploadImage = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);

    const token = typeof window !== 'undefined' ? 
      document.cookie.split('; ').find(row => row.startsWith('token='))?.split('=')[1] : null;

    const response = await fetch('http://localhost:4000/api/upload', {
      method: 'POST',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Image upload failed');
    }

    const data = await response.json();
    return data.imageUrl;
  };

  const handleSend = async () => {
    if ((!message.trim() && !imageFile) || sending) return;

    try {
      let imageUrl = null;
      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
      }

      await sendMessage({
        variables: {
          input: {
            chatId,
            content: message.trim() || null,
            imageUrl,
          },
        },
      });

      setMessage('');
      setImageFile(null);
      setImagePreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error: any) {
      alert(error.message || 'Failed to send message');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (chatLoading || messagesLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  const chat = chatData?.chat;
  const messages = messagesData?.messages || [];
  
  // Combine regular messages with subscription messages
  const allMessages = [...messages];
  if (subscriptionData?.messageAdded) {
    const newMessage = subscriptionData.messageAdded;
    if (!allMessages.find((m: any) => m.id === newMessage.id)) {
      allMessages.push(newMessage);
    }
  }

  const currentUserId = meData?.me?.id;

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 bg-white shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-blue-500 hover:text-blue-700">
            ← Back
          </Link>
          <div>
            <h1 className="text-xl font-bold">
              {chat?.type === 'GROUP'
                ? chat.name
                : chat?.participants
                    .filter((p: any) => p.id !== currentUserId)
                    .map((p: any) => p.username)
                    .join(', ')}
            </h1>
            {chat?.type === 'GROUP' && (
              <p className="text-sm text-gray-600">
                {chat.participants.length} participants
              </p>
            )}
          </div>
        </div>
        {chat?.type === 'GROUP' && (
          <div className="text-sm text-gray-600">
            Participants: {chat.participants.map((p: any) => p.username).join(', ')}
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gradient-to-b from-gray-50 to-white">
        {allMessages.map((msg: any, index: number) => {
          const isMyMessage = msg.sender.id === currentUserId;
          const showUsername = chat?.type === 'GROUP' || !isMyMessage;
          const showAvatar = true;
          
          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2 ${
                isMyMessage ? 'justify-end flex-row-reverse' : 'justify-start'
              }`}
            >
              {showAvatar && (
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                  isMyMessage ? 'bg-gradient-to-br from-indigo-500 to-purple-600' : 'bg-gradient-to-br from-pink-500 to-rose-600'
                }`}>
                  {msg.sender.username.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex flex-col max-w-xs lg:max-w-md">
                {showUsername && (
                  <div className={`text-xs font-semibold mb-1 px-2 ${
                    isMyMessage ? 'text-right text-indigo-600' : 'text-left text-gray-600'
                  }`}>
                    {msg.sender.username}
                    {isMyMessage && ' (Вы)'}
                  </div>
                )}
                <div
                  className={`px-4 py-3 rounded-2xl shadow-md ${
                    isMyMessage
                      ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-br-sm'
                      : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm'
                  }`}
                >
                  {msg.imageUrl && (
                    <div className="mb-2">
                      <img
                        src={msg.imageUrl}
                        alt="Shared"
                        className="max-w-full h-auto rounded-lg shadow-sm"
                      />
                    </div>
                  )}
                  {msg.content && (
                    <div className="break-words text-sm leading-relaxed">{msg.content}</div>
                  )}
                  <div
                    className={`text-xs mt-2 ${
                      isMyMessage ? 'text-indigo-100' : 'text-gray-500'
                    }`}
                  >
                    {format(new Date(msg.createdAt), 'HH:mm')}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-gray-200 bg-white shadow-lg">
        {imagePreview && (
          <div className="mb-2 relative inline-block">
            <img
              src={imagePreview}
              alt="Preview"
              className="max-w-xs max-h-40 rounded"
            />
            <button
              onClick={() => {
                setImageFile(null);
                setImagePreview(null);
                if (fileInputRef.current) {
                  fileInputRef.current.value = '';
                }
              }}
              className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
            >
              ×
            </button>
          </div>
        )}
        <div className="flex gap-2">
          <input
            type="file"
            ref={fileInputRef}
            accept="image/png,image/jpeg,image/jpg,image/webp"
            onChange={handleFileChange}
            className="hidden"
            id="file-input"
          />
          <label
            htmlFor="file-input"
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 cursor-pointer flex items-center"
          >
            📷
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Напишите сообщение..."
            rows={1}
            className="flex-1 px-4 py-3 border border-gray-300 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
          />
          <button
            onClick={handleSend}
            disabled={sending || (!message.trim() && !imageFile)}
            className="px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:from-indigo-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-md hover:shadow-lg transition-all transform hover:scale-105"
          >
            {sending ? '...' : 'Отправить'}
          </button>
        </div>
      </div>
    </div>
  );
}

