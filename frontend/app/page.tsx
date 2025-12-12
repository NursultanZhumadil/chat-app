'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ChatsPage from './chats/page';

export const dynamic = 'force-dynamic';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Redirect will be handled by ChatsPage
  }, []);

  return <ChatsPage />;
}

