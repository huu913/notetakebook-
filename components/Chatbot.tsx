
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Chat } from '@google/genai';
import { ChatMessage } from '../types';
import { SendIcon, TrashIcon } from './Icons';
import { useChatHistory } from '../hooks/useChatHistory';

interface ChatbotProps {
  modelName: 'gemini-2.5-flash-lite' | 'gemini-2.5-flash';
  title: string;
  intro: string;
}

export const Chatbot: React.FC<ChatbotProps> = ({ modelName, title, intro }) => {
  const { messages, setMessages, clearHistory } = useChatHistory(modelName);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chatRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      chatRef.current = ai.chats.create({
        model: modelName,
        history: messages.map(msg => ({
          role: msg.role,
          parts: [{ text: msg.text }]
        }))
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelName]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading || !chatRef.current) return;

    const userMessage: ChatMessage = { role: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      const response = await chatRef.current.sendMessage({ message: input });
      const modelMessage: ChatMessage = { role: 'model', text: response.text };
      setMessages(prev => [...prev, modelMessage]);
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'Failed to get response from AI';
      setError(errorMessage);
      setMessages(prev => [...prev, { role: 'model', text: `Error: ${errorMessage}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    clearHistory();
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      chatRef.current = ai.chats.create({ model: modelName });
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred');
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] bg-slate-900 p-4">
      <div className="text-center p-2 mb-4 relative">
        <h2 className="text-2xl font-bold text-sky-400">{title}</h2>
        <p className="text-slate-400">{intro}</p>
        {messages.length > 0 && (
          <button
            onClick={handleClear}
            className="absolute top-0 right-0 p-2 text-slate-400 hover:text-white transition-colors"
            aria-label="Clear chat history"
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        )}
      </div>
      <div className="flex-grow bg-slate-800 rounded-lg p-4 overflow-y-auto mb-4">
        <div className="space-y-4">
          {messages.map((msg, index) => (
            <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-xl p-3 rounded-lg ${msg.role === 'user' ? 'bg-sky-600' : 'bg-slate-700'}`}>
                <p className="whitespace-pre-wrap">{msg.text}</p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-slate-700 p-3 rounded-lg">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-slate-300 rounded-full animate-pulse"></div>
                  <div className="w-2 h-2 bg-slate-300 rounded-full animate-pulse delay-75"></div>
                  <div className="w-2 h-2 bg-slate-300 rounded-full animate-pulse delay-150"></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask me anything..."
          className="flex-grow bg-slate-800 text-white p-3 rounded-lg border-2 border-slate-700 focus:outline-none focus:border-sky-500"
          disabled={isLoading}
        />
        <button
          onClick={handleSend}
          disabled={isLoading || !input.trim()}
          className="bg-sky-500 text-white p-3 rounded-lg disabled:bg-slate-600 disabled:cursor-not-allowed hover:bg-sky-600 transition-colors"
        >
          <SendIcon className="w-6 h-6" />
        </button>
      </div>
      {error && <p className="text-red-400 text-center text-sm mt-2">{error}</p>}
    </div>
  );
};
