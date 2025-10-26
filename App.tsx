
import React, { useState } from 'react';
import { AppView } from './types';
import { Header } from './components/Header';
import { NoteEditor } from './components/NoteEditor';
import { LiveConversation } from './components/LiveConversation';
import { Chatbot } from './components/Chatbot';
import { GroundingSearch } from './components/GroundingSearch';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>('notes');

  const renderView = () => {
    switch (currentView) {
      case 'notes':
        return <NoteEditor />;
      case 'live':
        return <LiveConversation />;
      case 'chat-lite':
        return (
          <Chatbot
            key="chat-lite"
            modelName="gemini-2.5-flash-lite"
            title="Quick Bot"
            intro="Powered by gemini-2.5-flash-lite for low-latency responses."
          />
        );
      case 'chat-pro':
        return (
          <Chatbot
            key="chat-pro"
            modelName="gemini-2.5-flash"
            title="Pro Bot"
            intro="Powered by gemini-2.5-flash for general purpose questions."
          />
        );
      case 'grounding':
        return <GroundingSearch />;
      default:
        return <NoteEditor />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans">
      <Header currentView={currentView} setView={setCurrentView} />
      <main>
        {renderView()}
      </main>
    </div>
  );
};

export default App;
