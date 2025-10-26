
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality, Blob } from '@google/genai';
import { MicIcon, MicOffIcon, TrashIcon } from './Icons';
import { decode, encode, decodeAudioData } from '../services/audioUtils';
import { useTranscripts } from '../hooks/useTranscripts';

// @ts-ignore
const AudioContext = window.AudioContext || window.webkitAudioContext;

export const LiveConversation: React.FC = () => {
    const [isRecording, setIsRecording] = useState(false);
    const { transcripts, addTranscript, clearTranscripts } = useTranscripts();
    const [status, setStatus] = useState('Idle. Press Start to begin.');

    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const currentInputTranscriptionRef = useRef('');
    const currentOutputTranscriptionRef = useRef('');

    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    
    const nextStartTimeRef = useRef(0);
    const audioSources = useRef(new Set<AudioBufferSourceNode>());

    const handleStop = useCallback(async () => {
        setIsRecording(false);
        setStatus('Stopping session...');
        if (sessionPromiseRef.current) {
            const session = await sessionPromiseRef.current;
            session.close();
            sessionPromiseRef.current = null;
        }

        streamRef.current?.getTracks().forEach(track => track.stop());
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (mediaStreamSourceRef.current) {
            mediaStreamSourceRef.current.disconnect();
            mediaStreamSourceRef.current = null;
        }

        inputAudioContextRef.current?.close();
        outputAudioContextRef.current?.close();

        audioSources.current.forEach(source => source.stop());
        audioSources.current.clear();
        nextStartTimeRef.current = 0;
        
        setStatus('Session ended. Press Start to begin again.');
    }, []);
    
    const handleStart = async () => {
        setIsRecording(true);
        setStatus('Initializing...');

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            inputAudioContextRef.current = new AudioContext({ sampleRate: 16000 });
            outputAudioContextRef.current = new AudioContext({ sampleRate: 24000 });
            
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                config: {
                    responseModalities: [Modality.AUDIO],
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
                    },
                },
                callbacks: {
                    onopen: () => {
                        setStatus('Connection open. Start speaking.');
                        const source = inputAudioContextRef.current!.createMediaStreamSource(streamRef.current!);
                        mediaStreamSourceRef.current = source;

                        const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        scriptProcessorRef.current = scriptProcessor;
                        
                        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob: Blob = {
                                data: encode(new Uint8Array(new Int16Array(inputData.map(f => f * 32768)).buffer)),
                                mimeType: 'audio/pcm;rate=16000',
                            };
                            if (sessionPromiseRef.current) {
                                sessionPromiseRef.current.then((session) => {
                                    session.sendRealtimeInput({ media: pcmBlob });
                                });
                            }
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputAudioContextRef.current!.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                       if (message.serverContent?.inputTranscription) {
                            currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
                       }
                       if (message.serverContent?.outputTranscription) {
                            currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
                       }
                       if (message.serverContent?.turnComplete) {
                            const fullInput = currentInputTranscriptionRef.current.trim();
                            const fullOutput = currentOutputTranscriptionRef.current.trim();
                            
                            if (fullInput || fullOutput) {
                                addTranscript({ user: fullInput, model: fullOutput });
                            }
                            
                            currentInputTranscriptionRef.current = '';
                            currentOutputTranscriptionRef.current = '';
                       }

                       const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                       if (base64Audio && outputAudioContextRef.current) {
                           const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContextRef.current, 24000, 1);
                           const source = outputAudioContextRef.current.createBufferSource();
                           source.buffer = audioBuffer;
                           source.connect(outputAudioContextRef.current.destination);
                           
                           const currentTime = outputAudioContextRef.current.currentTime;
                           nextStartTimeRef.current = Math.max(nextStartTimeRef.current, currentTime);
                           
                           source.start(nextStartTimeRef.current);
                           nextStartTimeRef.current += audioBuffer.duration;
                           
                           audioSources.current.add(source);
                           source.onended = () => {
                               audioSources.current.delete(source);
                           };
                       }

                       if (message.serverContent?.interrupted) {
                          audioSources.current.forEach(source => source.stop());
                          audioSources.current.clear();
                          nextStartTimeRef.current = 0;
                       }
                    },
                    onclose: () => {
                        setStatus('Connection closed.');
                        if (isRecording) handleStop();
                    },
                    onerror: (e) => {
                        console.error(e);
                        setStatus(`Error: ${e.message}`);
                        if (isRecording) handleStop();
                    }
                }
            });

        } catch (error) {
            setStatus(`Error initializing: ${error.message}`);
            setIsRecording(false);
        }
    };
    
    useEffect(() => {
        return () => {
           if (isRecording) {
             handleStop();
           }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="flex flex-col h-[calc(100vh-80px)] p-4 md:p-6 bg-slate-900">
            <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-slate-800 mb-4 relative">
                <p className="text-lg font-semibold text-slate-300 mb-2">Live Conversation</p>
                <p className="text-sm text-slate-400 text-center">{status}</p>
                <button
                    onClick={isRecording ? handleStop : handleStart}
                    className={`mt-4 px-6 py-3 rounded-full font-bold text-white transition-all flex items-center gap-2 ${
                        isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-sky-500 hover:bg-sky-600'
                    }`}
                >
                    {isRecording ? <MicOffIcon className="w-6 h-6" /> : <MicIcon className="w-6 h-6" />}
                    {isRecording ? 'Stop Session' : 'Start Session'}
                </button>
                 {transcripts.length > 0 && !isRecording && (
                    <button 
                        onClick={clearTranscripts} 
                        className="absolute top-2 right-2 p-2 text-slate-400 hover:text-white transition-colors"
                        aria-label="Clear transcript history"
                    >
                        <TrashIcon className="w-5 h-5" />
                    </button>
                )}
            </div>

            <div className="flex-grow bg-slate-800 rounded-lg p-4 overflow-y-auto">
                <div className="space-y-4">
                    {transcripts.map((t, index) => (
                        <div key={index} className="space-y-2">
                            {t.user && (
                                <div className="flex justify-end">
                                    <p className="bg-sky-600 p-3 rounded-lg max-w-lg">{t.user}</p>
                                </div>
                            )}
                            {t.model && (
                                <div className="flex justify-start">
                                    <p className="bg-slate-700 p-3 rounded-lg max-w-lg">{t.model}</p>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
