import type { Metadata } from 'next';
import { AiChatPage } from '@/features/ai-chat/AiChatPage';

export const metadata: Metadata = {
  title: 'ជំនួយការ AI · AI Chat · Weather Forecast Cambodia',
};

export default function ChatPage() {
  return <AiChatPage />;
}
