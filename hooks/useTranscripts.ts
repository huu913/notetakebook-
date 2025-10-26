
import { useState, useEffect, useCallback } from 'react';

type Transcript = { user?: string; model?: string; };

const STORAGE_KEY = 'gemini-live-transcripts';

export const useTranscripts = () => {
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);

  useEffect(() => {
    try {
      const storedTranscripts = localStorage.getItem(STORAGE_KEY);
      if (storedTranscripts) {
        setTranscripts(JSON.parse(storedTranscripts));
      }
    } catch (error) {
      console.error("Failed to load transcripts from localStorage", error);
    }
  }, []);

  useEffect(() => {
    try {
      if (transcripts.length > 0) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(transcripts));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error)
    {
      console.error("Failed to save transcripts to localStorage", error);
    }
  }, [transcripts]);
  
  const addTranscript = useCallback((transcript: Transcript) => {
    setTranscripts(prev => [...prev, transcript]);
  }, []);
  
  const clearTranscripts = useCallback(() => {
    setTranscripts([]);
  }, []);

  return { transcripts, addTranscript, clearTranscripts };
};
