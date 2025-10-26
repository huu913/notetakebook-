
import React from 'react';
import { AppView } from '../types';
import { NoteIcon, LiveIcon, ChatIcon, SearchIcon } from './Icons';

interface HeaderProps {
  currentView: AppView;
  setView: (view: AppView) => void;
}

const NavButton = ({ isActive, onClick, children }: { isActive: boolean, onClick: () => void, children: React.ReactNode }) => (
    <button
        onClick={onClick}
        className={`flex flex-col sm:flex-row items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
            isActive ? 'bg-sky-500 text-white' : 'text-slate-300 hover:bg-slate-700 hover:text-white'
        }`}
    >
        {children}
    </button>
);

export const Header: React.FC<HeaderProps> = ({ currentView, setView }) => {
  return (
    <header className="bg-slate-800 shadow-md">
      <nav className="container mx-auto px-4 py-3 flex flex-col sm:flex-row justify-between items-center">
        <div className="flex items-center gap-3 mb-3 sm:mb-0">
          <svg className="w-8 h-8 text-sky-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15v-2h2v2h-2zm2-4h-2V7h2v6z"></path></svg>
          <h1 className="text-xl font-bold text-white">Gemini Note AI</h1>
        </div>
        <div className="flex flex-wrap justify-center items-center gap-2 sm:gap-4">
          <NavButton isActive={currentView === 'notes'} onClick={() => setView('notes')}>
            <NoteIcon className="w-5 h-5" />
            Notes
          </NavButton>
          <NavButton isActive={currentView === 'live'} onClick={() => setView('live')}>
            <LiveIcon className="w-5 h-5" />
            Live Chat
          </NavButton>
          <NavButton isActive={currentView === 'chat-lite'} onClick={() => setView('chat-lite')}>
            <ChatIcon className="w-5 h-5" />
            Quick Bot
          </NavButton>
          <NavButton isActive={currentView === 'chat-pro'} onClick={() => setView('chat-pro')}>
            <ChatIcon className="w-5 h-5" />
            Pro Bot
          </NavButton>
          <NavButton isActive={currentView === 'grounding'} onClick={() => setView('grounding')}>
            <SearchIcon className="w-5 h-5" />
            Grounded Search
          </NavButton>
        </div>
      </nav>
    </header>
  );
};
