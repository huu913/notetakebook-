
import React, { useState } from 'react';
import { GoogleGenAI, GenerateContentConfig, Tool } from '@google/genai';
import { GroundingResult } from '../types';
import { SendIcon } from './Icons';

type SearchType = 'web' | 'maps';

const GroundingChunkDisplay = ({ chunks }: { chunks: GroundingResult['chunks'] }) => {
  if (!chunks || chunks.length === 0) return null;

  const webChunks = chunks.filter(c => c.web);
  const mapChunks = chunks.filter(c => c.maps);

  return (
    <div className="mt-4 pt-4 border-t border-slate-700">
      <h4 className="font-semibold text-slate-300 mb-2">Sources:</h4>
      {webChunks.length > 0 && (
        <ul className="list-disc list-inside space-y-1">
          {webChunks.map((chunk, index) => (
            <li key={`web-${index}`}>
              <a href={chunk.web.uri} target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">
                {chunk.web.title || chunk.web.uri}
              </a>
            </li>
          ))}
        </ul>
      )}
      {mapChunks.length > 0 && (
         <ul className="list-disc list-inside space-y-1 mt-2">
          {mapChunks.map((chunk, index) => (
            <li key={`map-${index}`}>
              <a href={chunk.maps.uri} target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">
                {chunk.maps.title || 'View on Google Maps'}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};


export const GroundingSearch: React.FC = () => {
  const [searchType, setSearchType] = useState<SearchType>('web');
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<GroundingResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      let config: GenerateContentConfig = {};
      let tools: Tool[] = [];

      if (searchType === 'web') {
        tools.push({ googleSearch: {} });
      } else { // maps
        tools.push({ googleMaps: {} });
        try {
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject);
          });
          config.toolConfig = {
            retrievalConfig: {
              latLng: {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
              }
            }
          }
        } catch (geoError) {
          console.warn("Could not get geolocation, proceeding without it.", geoError);
          setError("Could not get your location. Map results may be less accurate.");
        }
      }
      
      config.tools = tools;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: query,
        config: config
      });
      
      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;

      setResult({
        text: response.text,
        chunks: groundingMetadata?.groundingChunks || []
      });

    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] p-4 md:p-6 bg-slate-900">
      <div className="text-center p-2 mb-4">
        <h2 className="text-2xl font-bold text-sky-400">Grounded Search</h2>
        <p className="text-slate-400">Get up-to-date and accurate information using Google Search and Maps.</p>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-2 mb-4">
        <div className="flex bg-slate-800 rounded-lg p-1">
          <button
            onClick={() => setSearchType('web')}
            className={`px-4 py-2 rounded-md font-semibold transition-colors ${searchType === 'web' ? 'bg-sky-500 text-white' : 'text-slate-300'}`}
          >
            Web Search
          </button>
          <button
            onClick={() => setSearchType('maps')}
            className={`px-4 py-2 rounded-md font-semibold transition-colors ${searchType === 'maps' ? 'bg-sky-500 text-white' : 'text-slate-300'}`}
          >
            Maps Search
          </button>
        </div>
        <div className="flex-grow flex items-center gap-2 w-full">
            <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            placeholder={searchType === 'web' ? 'e.g., Who won the latest F1 race?' : 'e.g., Good coffee shops near me'}
            className="w-full bg-slate-800 text-white p-3 rounded-lg border-2 border-slate-700 focus:outline-none focus:border-sky-500"
            />
            <button
                onClick={handleSearch}
                disabled={isLoading || !query.trim()}
                className="bg-sky-500 text-white p-3 rounded-lg disabled:bg-slate-600 disabled:cursor-not-allowed hover:bg-sky-600 transition-colors"
            >
                <SendIcon className="w-6 h-6" />
            </button>
        </div>
      </div>
      
      <div className="flex-grow bg-slate-800 rounded-lg p-4 overflow-y-auto">
        {isLoading && <p className="text-center text-slate-400">Searching...</p>}
        {error && <p className="text-center text-red-400">{error}</p>}
        {result && (
          <div className="prose prose-invert max-w-none">
            <p>{result.text}</p>
            <GroundingChunkDisplay chunks={result.chunks} />
          </div>
        )}
        {!isLoading && !result && <p className="text-center text-slate-500">Ask a question to see results.</p>}
      </div>
    </div>
  );
};
