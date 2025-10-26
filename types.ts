
import { GroundingChunk } from "@google/genai";

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface GroundingResult {
  text: string;
  chunks: GroundingChunk[];
}

export type AppView = 'notes' | 'live' | 'chat-lite' | 'chat-pro' | 'grounding';
