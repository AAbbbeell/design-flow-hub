import { useState, useEffect } from "react";
import type { Message } from "@/types/project";

interface UseUnreadMessagesOptions {
  messages: Message[];
  projectId: string;
  storageKey?: string;
}

/**
 * Hook to track unread messages using localStorage
 */
export function useUnreadMessages({ messages, projectId, storageKey }: UseUnreadMessagesOptions) {
  const [unreadCount, setUnreadCount] = useState(0);
  const key = storageKey || `lastViewed_${projectId}_messages`;

  useEffect(() => {
    if (messages.length > 0) {
      const lastViewedTime = localStorage.getItem(key);
      
      if (lastViewedTime) {
        const unread = messages.filter((msg) => {
          return new Date(msg.created_at) > new Date(lastViewedTime);
        }).length;
        setUnreadCount(unread);
      } else {
        setUnreadCount(messages.length);
      }
    } else {
      setUnreadCount(0);
    }
  }, [messages, key]);

  const markAsRead = () => {
    localStorage.setItem(key, new Date().toISOString());
    setUnreadCount(0);
  };

  return { unreadCount, markAsRead };
}
