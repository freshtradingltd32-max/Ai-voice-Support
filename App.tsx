import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  Cpu,
  HardDrive,
  MemoryStick,
  Mic,
  PhoneOff,
  MessageSquare,
  Activity,
  ShieldCheck,
  Server
} from 'lucide-react';
import { SessionStatus, Message, ConsultationSummary } from './types';
import { SYSTEM_INSTRUCTION } from './constants';

// Audio utilities
const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

const App: React.FC = () => {
  const [status, setStatus] = useState<SessionStatus>(SessionStatus.IDLE);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentUserText, setCurrentUserText] = useState('');
  const [currentAiText, setCurrentAiText] = useState('');
  const [summary, setSummary] = useState<ConsultationSummary | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const audioQueueRef = useRef<AudioBuffer[]>([]);
  const isPlayingRef = useRef(false);

  // Play queued audio buffers
  const playAudioQueue = useCallback(async () => {
    if (isPlayingRef.current || audioQueueRef.current.length === 0 || !audioContextRef.current) {
      return;
    }

    isPlayingRef.current = true;

    while (audioQueueRef.current.length > 0 && audioContextRef.current) {
      const buffer = audioQueueRef.current.shift()!;
      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current.destination);

      await new Promise<void>((resolve) => {
        source.onended = () => resolve();
        source.start();
      });
    }

    isPlayingRef.current = false;
  }, []);

  // Process incoming audio data
  const processAudioData = useCallback(async (base64Audio: string) => {
    if (!audioContextRef.current) return;

    try {
      const audioData = base64ToArrayBuffer(base64Audio);
      const audioBuffer = await audioContextRef.current.decodeAudioData(audioData);
      audioQueueRef.current.push(audioBuffer);
      playAudioQueue();
    } catch (error) {
      console.error('Error processing audio:', error);
    }
  }, [playAudioQueue]);

  const startSession = async () => {
    if (status !== SessionStatus.IDLE) return;

    setStatus(SessionStatus.CONNECTING);
    setMessages([]);
    setCurrentUserText('');
    setCurrentAiText('');
    setSummary(null);

    try {
      // Get API key
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
        throw new Error('Please set your VITE_GEMINI_API_KEY in the .env file');
      }

      // Initialize audio context for playback
      audioContextRef.current = new AudioContext({ sampleRate: 24000 });

      // Get microphone
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 16000
        }
      });
      mediaStreamRef.current = stream;

      // Connect WebSocket
      const ws = new WebSocket(
        `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent?key=${apiKey}`
      );
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');

        // Send setup message
        ws.send(JSON.stringify({
          setup: {
            model: 'models/gemini-2.0-flash-exp',
            generation_config: {
              response_modalities: ['AUDIO'],
              speech_config: {
                voice_config: {
                  prebuilt_voice_config: {
                    voice_name: 'Puck'
                  }
                }
              }
            },
            system_instruction: {
              parts: [{ text: SYSTEM_INSTRUCTION }]
            },
            tools: [{
              function_declarations: [{
                name: 'saveConsultation',
                description: 'Saves hardware consultation summary',
                parameters: {
                  type: 'OBJECT',
                  properties: {
                    useCase: {
                      type: 'STRING',
                      enum: ['gaming', 'content creation', 'general']
                    },
                    recommendations: {
                      type: 'ARRAY',
                      items: {
                        type: 'OBJECT',
                        properties: {
                          component: { type: 'STRING' },
                          model: { type: 'STRING' },
                          reason: { type: 'STRING' }
                        }
                      }
                    },
                    email: { type: 'STRING' },
                    phone: { type: 'STRING' }
                  },
                  required: ['useCase', 'recommendations']
                }
              }]
            }]
          }
        }));

        // Set up audio capture
        const audioCtx = new AudioContext({ sampleRate: 16000 });
        const source = audioCtx.createMediaStreamSource(stream);
        const processor = audioCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (e) => {
          if (ws.readyState === WebSocket.OPEN) {
            const inputData = e.inputBuffer.getChannelData(0);
            const int16 = new Int16Array(inputData.length);

            for (let i = 0; i < inputData.length; i++) {
              int16[i] = Math.max(-32768, Math.min(32767, inputData[i] * 32768));
            }

            const base64 = arrayBufferToBase64(int16.buffer);

            ws.send(JSON.stringify({
              realtime_input: {
                media_chunks: [{
                  mime_type: 'audio/pcm',
                  data: base64
                }]
              }
            }));
          }
        };

        source.connect(processor);
        processor.connect(audioCtx.destination);

        setStatus(SessionStatus.ACTIVE);
      };

      ws.onmessage = async (event) => {
        const data = JSON.parse(event.data);

        if (data.setupComplete) {
          console.log('Setup complete');
        }

        if (data.serverContent) {
          const { modelTurn, turnComplete, interrupted } = data.serverContent;

          // Process audio and text
          if (modelTurn?.parts) {
            for (const part of modelTurn.parts) {
              // Audio output
              if (part.inlineData?.mimeType === 'audio/pcm' && part.inlineData?.data) {
                await processAudioData(part.inlineData.data);
              }

              // Text transcription
              if (part.text) {
                setCurrentAiText(prev => prev + part.text);
              }
            }
          }

          // Turn complete
          if (turnComplete) {
            setMessages(prev => {
              const newMessages = [...prev];
              if (currentUserText) newMessages.push({ role: 'user', text: currentUserText });
              if (currentAiText) newMessages.push({ role: 'assistant', text: currentAiText });
              return newMessages;
            });
            setCurrentUserText('');
            setCurrentAiText('');
          }

          // Interrupted
          if (interrupted) {
            audioQueueRef.current = [];
            isPlayingRef.current = false;
          }
        }

        // Tool calls
        if (data.toolCall?.functionCalls) {
          for (const fc of data.toolCall.functionCalls) {
            if (fc.name === 'saveConsultation') {
              console.log('Consultation saved:', fc.args);
              setSummary(fc.args);

              ws.send(JSON.stringify({
                tool_response: {
                  function_responses: [{
                    id: fc.id,
                    name: fc.name,
                    response: { success: true }
                  }]
                }
              }));
            }
          }
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setStatus(SessionStatus.ERROR);
      };

      ws.onclose = () => {
        console.log('WebSocket closed');
        setStatus(SessionStatus.IDLE);
      };

    } catch (error: any) {
      console.error('Failed to start session:', error);
      setStatus(SessionStatus.ERROR);
      alert(error.message || 'Failed to start session. Check console for details.');
    }
  };

  const stopSession = useCallback(() => {
    // Close WebSocket
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    // Stop media stream
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }

    // Disconnect processor
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }

    // Close audio context
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    // Clear queue
    audioQueueRef.current = [];
    isPlayingRef.current = false;

    setStatus(SessionStatus.IDLE);
  }, []);

  useEffect(() => {
    return () => stopSession();
  }, [stopSession]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-xl sticky top-0 z-50 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Server className="text-emerald-500" size={28} />
            <h1 className="font-black text-2xl tracking-tight">Apex Hardware PRO</h1>
          </div>
          {status === SessionStatus.ACTIVE && (
            <button
              onClick={stopSession}
              className="bg-red-500 hover:bg-red-600 px-6 py-2 rounded-xl font-bold text-white shadow-lg transition-all flex items-center gap-2"
            >
              <PhoneOff size={18} />
              Disconnect
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 flex flex-col gap-6">
          {/* Voice Interface */}
          <div className={`relative bg-slate-900 border rounded-3xl p-12 flex flex-col items-center justify-center min-h-[400px] transition-all ${
            status === SessionStatus.ACTIVE 
              ? 'border-emerald-500/50 shadow-xl shadow-emerald-500/20' 
              : 'border-slate-800'
          }`}>
            {status === SessionStatus.IDLE || status === SessionStatus.ERROR ? (
              <div className="text-center">
                <Mic className="w-24 h-24 text-emerald-500 mx-auto mb-8 animate-pulse" />
                <h2 className="text-4xl font-black mb-4 bg-gradient-to-r from-emerald-400 to-blue-500 bg-clip-text text-transparent">
                  Start Hardware Audit
                </h2>
                <p className="text-slate-400 mb-8 max-w-md text-lg">
                  Connect with Claude for personalized hardware recommendations
                </p>
                <button
                  onClick={startSession}
                  className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white px-12 py-6 rounded-2xl font-black text-xl shadow-2xl shadow-emerald-500/30 hover:scale-105 transition-transform"
                >
                  Begin Voice Chat
                </button>
                {status === SessionStatus.ERROR && (
                  <p className="mt-6 text-red-400 font-semibold text-sm">
                    ⚠️ Connection Error - Check API key in .env file
                  </p>
                )}
              </div>
            ) : status === SessionStatus.CONNECTING ? (
              <div className="text-center">
                <div className="w-24 h-24 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
                <div className="text-emerald-500 font-black text-xl animate-pulse uppercase tracking-widest">
                  Connecting...
                </div>
              </div>
            ) : (
              <div className="w-full flex flex-col items-center">
                {/* Waveform Animation */}
                <div className="flex gap-2 h-48 items-center mb-8">
                  {Array.from({ length: 40 }).map((_, i) => (
                    <div
                      key={i}
                      className="w-2 bg-gradient-to-t from-emerald-500 to-blue-500 rounded-full animate-waveform"
                      style={{
                        height: `${20 + Math.random() * 80}%`,
                        animationDelay: `${i * 0.05}s`
                      }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-3 text-emerald-500">
                  <div className="w-4 h-4 bg-emerald-500 rounded-full animate-pulse"></div>
                  <span className="font-bold text-lg">Session Active</span>
                </div>
              </div>
            )}
          </div>

          {/* Transcript & Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Transcript */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 h-[350px] overflow-y-auto">
              <h3 className="font-bold text-slate-500 uppercase text-xs tracking-widest mb-4 flex items-center gap-2">
                <MessageSquare size={16} /> Live Transcript
              </h3>
              <div className="space-y-4 font-mono text-sm">
                {messages.map((msg, i) => (
                  <div key={i} className="leading-relaxed">
                    <span className={`font-bold ${msg.role === 'user' ? 'text-blue-400' : 'text-emerald-400'}`}>
                      {msg.role === 'user' ? 'YOU' : 'CLAUDE'}:
                    </span>
                    <span className="text-slate-300 ml-2">{msg.text}</span>
                  </div>
                ))}
                {currentUserText && (
                  <div className="text-blue-300 italic animate-pulse">
                    <span className="font-bold">YOU:</span> {currentUserText}
                  </div>
                )}
                {currentAiText && (
                  <div className="text-emerald-300 italic animate-pulse">
                    <span className="font-bold">CLAUDE:</span> {currentAiText}
                  </div>
                )}
                {messages.length === 0 && !currentUserText && !currentAiText && (
                  <p className="text-slate-600 italic text-sm">
                    Transcript will appear here...
                  </p>
                )}
              </div>
            </div>

            {/* Summary */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 h-[350px] overflow-y-auto">
              <h3 className="font-bold text-slate-500 uppercase text-xs tracking-widest mb-4 flex items-center gap-2">
                <Activity size={16} /> Consultation Summary
              </h3>
              {summary ? (
                <div className="space-y-4">
                  <div className="bg-gradient-to-br from-emerald-500/20 to-blue-500/10 p-4 rounded-2xl border border-emerald-500/30">
                    <p className="text-xs font-black text-emerald-400 mb-1">USE CASE</p>
                    <p className="font-bold text-white capitalize text-lg">{summary.useCase}</p>
                  </div>
                  {summary.recommendations?.map((r, i) => (
                    <div key={i} className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700">
                      <p className="text-sm font-bold text-white mb-2">
                        <span className="text-emerald-400">{r.component}:</span> {r.model}
                      </p>
                      <p className="text-xs text-slate-400 leading-relaxed">{r.reason}</p>
                    </div>
                  ))}
                  {summary.email && (
                    <div className="bg-blue-500/10 p-3 rounded-xl border border-blue-500/30">
                      <p className="text-xs font-bold text-blue-400 mb-1">CONTACT</p>
                      <p className="text-sm text-slate-200">{summary.email}</p>
                      {summary.phone && <p className="text-sm text-slate-200">{summary.phone}</p>}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-slate-600 italic text-sm">
                  Recommendations will appear here during consultation...
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
            <h4 className="font-black text-xs text-slate-500 uppercase tracking-widest mb-6">
              Hardware Expertise
            </h4>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Cpu className="text-emerald-500" size={20} />
                <span className="text-sm font-semibold">Processors</span>
              </div>
              <div className="flex items-center gap-3">
                <MemoryStick className="text-blue-500" size={20} />
                <span className="text-sm font-semibold">RAM Memory</span>
              </div>
              <div className="flex items-center gap-3">
                <HardDrive className="text-amber-500" size={20} />
                <span className="text-sm font-semibold">SSD Storage</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
            <h4 className="font-black text-xs text-slate-500 uppercase tracking-widest mb-6">
              AI Ethics
            </h4>
            <div className="space-y-3 text-xs text-slate-400">
              <div className="flex gap-2 items-start">
                <ShieldCheck size={16} className="text-emerald-500 flex-shrink-0 mt-0.5" />
                <span>Transparent AI Assistant</span>
              </div>
              <div className="flex gap-2 items-start">
                <ShieldCheck size={16} className="text-emerald-500 flex-shrink-0 mt-0.5" />
                <span>Consent-Based Data</span>
              </div>
              <div className="flex gap-2 items-start">
                <ShieldCheck size={16} className="text-emerald-500 flex-shrink-0 mt-0.5" />
                <span>Privacy Protected</span>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-500/10 via-blue-500/10 to-purple-500/10 border border-emerald-500/30 rounded-3xl p-6">
            <h4 className="font-black text-xs text-emerald-400 uppercase tracking-widest mb-4">
              How It Works
            </h4>
            <ol className="space-y-3 text-xs text-slate-300">
              <li className="flex gap-3">
                <span className="text-emerald-500 font-bold">1.</span>
                <span>Click "Begin Voice Chat"</span>
              </li>
              <li className="flex gap-3">
                <span className="text-emerald-500 font-bold">2.</span>
                <span>Allow microphone access</span>
              </li>
              <li className="flex gap-3">
                <span className="text-emerald-500 font-bold">3.</span>
                <span>Speak about your needs</span>
              </li>
              <li className="flex gap-3">
                <span className="text-emerald-500 font-bold">4.</span>
                <span>Get expert recommendations</span>
              </li>
            </ol>
          </div>
        </aside>
      </main>

      <style>{`
        @keyframes waveform {
          0%, 100% { transform: scaleY(0.3); }
          50% { transform: scaleY(1.5); }
        }
        .animate-waveform {
          animation: waveform 1s ease-in-out infinite;
          transform-origin: center;
        }
      `}</style>
    </div>
  );
};

export default App;
