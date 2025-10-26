
import { useState, useEffect, useCallback } from 'react';
import { ChatMessage } from '../types';

const getStorageKey = (chatId: string) => `gemini-chat-history-${chatId}`;

export const useChatHistory = (chatId: string) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    try {
      const storedMessages = localStorage.getItem(getStorageKey(chatId));
      if (storedMessages) {
        setMessages(JSON.parse(storedMessages));
      } else {
        setMessages([]);
      }
    } catch (error) {
      console.error(`Failed to load messages for ${chatId} from localStorage`, error);
      setMessages([]);
    }
  }, [chatId]);

  useEffect(() => {
    try {
      if (messages.length > 0) {
        localStorage.setItem(getStorageKey(chatId), JSON.stringify(messages));
      } else {
        localStorage.removeItem(getStorageKey(chatId));
      }
    } catch (error) {
      console.error(`Failed to save messages for ${chatId} to localStorage`, error);
    }
  }, [messages, chatId]);

  const clearHistory = useCallback(() => {
    setMessages([]);
  }, []);

  return { messages, setMessages, clearHistory };
};
