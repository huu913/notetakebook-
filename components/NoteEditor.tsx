
import React, { useState, useEffect } from 'react';
import { useNotes } from '../hooks/useNotes';
import { Note } from '../types';

export const NoteEditor: React.FC = () => {
  const { notes, addNote, updateNote, deleteNote } = useNotes();
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [currentTitle, setCurrentTitle] = useState('');
  const [currentContent, setCurrentContent] = useState('');

  const activeNote = notes.find(n => n.id === activeNoteId);

  useEffect(() => {
    if (activeNote) {
      setCurrentTitle(activeNote.title);
      setCurrentContent(activeNote.content);
    } else {
      setCurrentTitle('');
      setCurrentContent('');
    }
  }, [activeNote]);

  const handleSave = () => {
    if (!activeNoteId) return;
    updateNote(activeNoteId, currentTitle, currentContent);
  };
  
  const handleNewNote = () => {
    const newId = addNote('New Note', '');
    setActiveNoteId(newId);
  }

  return (
    <div className="flex h-[calc(100vh-80px)]">
      <aside className="w-1/3 md:w-1/4 h-full bg-slate-800 p-4 overflow-y-auto">
        <button
          onClick={handleNewNote}
          className="w-full bg-sky-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-sky-600 transition-colors mb-4"
        >
          New Note
        </button>
        <ul>
          {notes.map(note => (
            <li
              key={note.id}
              onClick={() => setActiveNoteId(note.id)}
              className={`p-3 rounded-lg cursor-pointer mb-2 transition-colors ${
                activeNoteId === note.id ? 'bg-sky-600' : 'hover:bg-slate-700'
              }`}
            >
              <h3 className="font-semibold truncate">{note.title || 'Untitled'}</h3>
              <p className="text-xs text-slate-400 truncate">{note.content || 'No content'}</p>
            </li>
          ))}
        </ul>
      </aside>
      <main className="w-2/3 md:w-3/4 h-full flex flex-col p-4 md:p-6">
        {activeNoteId ? (
          <>
            <input
              type="text"
              value={currentTitle}
              onChange={e => setCurrentTitle(e.target.value)}
              onBlur={handleSave}
              placeholder="Note Title"
              className="w-full bg-slate-800 text-white text-2xl font-bold p-2 mb-4 rounded-lg border-2 border-slate-700 focus:outline-none focus:border-sky-500"
            />
            <textarea
              value={currentContent}
              onChange={e => setCurrentContent(e.target.value)}
              onBlur={handleSave}
              placeholder="Start writing..."
              className="w-full flex-grow bg-slate-900 text-slate-200 p-4 rounded-lg resize-none border-2 border-slate-800 focus:outline-none focus:border-sky-500"
            />
            <button
              onClick={() => {
                deleteNote(activeNoteId);
                setActiveNoteId(null);
              }}
              className="mt-4 bg-red-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-red-600 transition-colors self-end"
            >
              Delete Note
            </button>
          </>
        ) : (
          <div className="flex-grow flex items-center justify-center text-slate-500">
            <p className="text-xl">Select a note or create a new one to get started.</p>
          </div>
        )}
      </main>
    </div>
  );
};
