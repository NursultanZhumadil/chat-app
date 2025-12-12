'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@apollo/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CHATS, USERS, ME } from '@/lib/graphql/queries';
import { START_DM, CREATE_GROUP_CHAT } from '@/lib/graphql/mutations';
import { removeAuthToken, isAuthenticated } from '@/lib/auth';
import { format } from 'date-fns';

export const dynamic = 'force-dynamic';

export default function ChatsPage() {
  const router = useRouter();
  
  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
    }
  }, [router]);
  const [showUsers, setShowUsers] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [searchUsers, setSearchUsers] = useState('');
  const [groupName, setGroupName] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

  const { data: meData } = useQuery(ME);
  const { data: chatsData, loading: chatsLoading, refetch: refetchChats } = useQuery(CHATS);
  const { data: usersData, loading: usersLoading } = useQuery(USERS, {
    variables: { search: searchUsers || undefined },
    skip: !showUsers && !showCreateGroup,
  });

  const [startDM] = useMutation(START_DM, {
    onCompleted: (data) => {
      router.push(`/chats/${data.startDM.id}`);
      setShowUsers(false);
    },
    refetchQueries: [{ query: CHATS }],
  });

  const [createGroupChat] = useMutation(CREATE_GROUP_CHAT, {
    onCompleted: (data) => {
      router.push(`/chats/${data.createGroupChat.id}`);
      setShowCreateGroup(false);
      setGroupName('');
      setSelectedUsers([]);
    },
    refetchQueries: [{ query: CHATS }],
  });

  const handleStartDM = (userId: string) => {
    startDM({ variables: { userId } });
  };

  const handleToggleUserSelection = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleCreateGroup = () => {
    if (!groupName.trim() || selectedUsers.length < 2) {
      alert('Group name is required and at least 2 other users must be selected');
      return;
    }
    createGroupChat({
      variables: {
        input: {
          name: groupName,
          participantIds: selectedUsers,
        },
      },
    });
  };

  const handleLogout = () => {
    removeAuthToken();
    router.push('/login');
  };

  const chats = chatsData?.chats || [];

  return (
    <div className="flex h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      {/* Sidebar */}
      <div className="w-80 bg-white/95 backdrop-blur-lg border-r border-gray-200 flex flex-col shadow-xl">
        <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-indigo-500 to-purple-600 flex justify-between items-center">
          <h1 className="text-xl font-bold text-white">💬 Чаты</h1>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setShowUsers(true);
                setShowCreateGroup(false);
              }}
              className="px-3 py-1 bg-white/20 text-white rounded-lg text-sm hover:bg-white/30 backdrop-blur-sm transition-all font-medium"
            >
              + DM
            </button>
            <button
              onClick={() => {
                setShowCreateGroup(true);
                setShowUsers(false);
              }}
              className="px-3 py-1 bg-white/20 text-white rounded-lg text-sm hover:bg-white/30 backdrop-blur-sm transition-all font-medium"
            >
              + Группа
            </button>
            <button
              onClick={handleLogout}
              className="px-3 py-1 bg-red-500/80 text-white rounded-lg text-sm hover:bg-red-600 backdrop-blur-sm transition-all font-medium"
            >
              Выход
            </button>
          </div>
        </div>

        {/* Users/Group Creation Panel */}
        {(showUsers || showCreateGroup) && (
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            {showCreateGroup && (
              <>
                <input
                  type="text"
                  placeholder="Group name"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded mb-2"
                />
                <p className="text-sm text-gray-600 mb-2">
                  Select at least 2 users ({selectedUsers.length} selected)
                </p>
                <div className="max-h-40 overflow-y-auto mb-2">
                  {usersData?.users?.map((user: any) => (
                    <label
                      key={user.id}
                      className="flex items-center p-2 hover:bg-gray-200 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedUsers.includes(user.id)}
                        onChange={() => handleToggleUserSelection(user.id)}
                        className="mr-2"
                      />
                      {user.username}
                    </label>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleCreateGroup}
                    disabled={!groupName.trim() || selectedUsers.length < 2}
                    className="flex-1 px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600 disabled:opacity-50"
                  >
                    Create
                  </button>
                  <button
                    onClick={() => {
                      setShowCreateGroup(false);
                      setGroupName('');
                      setSelectedUsers([]);
                    }}
                    className="px-3 py-1 bg-gray-500 text-white rounded text-sm hover:bg-gray-600"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
            {showUsers && (
              <>
                <input
                  type="text"
                  placeholder="Search users..."
                  value={searchUsers}
                  onChange={(e) => setSearchUsers(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded mb-2"
                />
                <div className="max-h-60 overflow-y-auto">
                  {usersLoading ? (
                    <div className="text-center py-4 text-gray-500">Loading...</div>
                  ) : (
                    usersData?.users?.map((user: any) => (
                      <button
                        key={user.id}
                        onClick={() => handleStartDM(user.id)}
                        className="w-full text-left p-2 hover:bg-gray-200 rounded"
                      >
                        {user.username}
                      </button>
                    ))
                  )}
                </div>
                <button
                  onClick={() => setShowUsers(false)}
                  className="mt-2 w-full px-3 py-1 bg-gray-500 text-white rounded text-sm hover:bg-gray-600"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        )}

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto">
          {chatsLoading ? (
            <div className="text-center py-4 text-gray-500">Loading chats...</div>
          ) : chats.length === 0 ? (
            <div className="text-center py-4 text-gray-500">No chats yet</div>
          ) : (
            chats.map((chat: any) => (
              <Link
                key={chat.id}
                href={`/chats/${chat.id}`}
                className="block p-4 border-b border-gray-100 hover:bg-gradient-to-r hover:from-indigo-50 hover:to-purple-50 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="font-bold text-gray-800 text-base">
                    {chat.type === 'GROUP'
                      ? `👥 ${chat.name}`
                      : chat.participants
                          .filter((p: any) => p.id !== meData?.me?.id)
                          .map((p: any) => `💬 ${p.username}`)
                          .join(', ')}
                  </div>
                  {chat.lastMessage && (
                    <div className="text-xs text-gray-500 font-medium">
                      {format(new Date(chat.updatedAt), 'HH:mm')}
                    </div>
                  )}
                </div>
                {chat.lastMessage && (
                  <div className="text-sm text-gray-600 truncate">
                    <span className="font-semibold text-indigo-600">
                      {chat.lastMessage.sender.username}:
                    </span>{' '}
                    <span className="text-gray-700">
                      {chat.lastMessage.content || '📷 Изображение'}
                    </span>
                  </div>
                )}
              </Link>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Area Placeholder */}
      <div className="flex-1 flex items-center justify-center text-gray-500">
        Select a chat to start messaging
      </div>
    </div>
  );
}

