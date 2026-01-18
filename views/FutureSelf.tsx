
import React, { useState, useRef, useEffect } from 'react';
import { Moment, UserProfile, FutureInteraction, Emotion, Language } from '../types';
import { askFutureSelfStream } from '../services/geminiService';
import { translations } from '../i18n';

interface FutureSelfProps {
  profile: UserProfile;
  moments: Moment[];
  onInteractionSave: (interaction: FutureInteraction) => void;
  lang: Language;
}

const FutureSelf: React.FC<FutureSelfProps> = ({ profile, moments, onInteractionSave, lang }) => {
  const [question, setQuestion] = useState('');
  const [streamingResponse, setStreamingResponse] = useState<string>('');
  const [isThinking, setIsThinking] = useState(false);
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [isFocused, setIsFocused] = useState(false);
  
  const t = translations[lang];
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleViewportChange = () => {
      if (window.visualViewport) {
        const offset = window.innerHeight - window.visualViewport.height;
        setKeyboardOffset(offset > 0 ? offset : 0);
      }
    };

    window.visualViewport?.addEventListener('resize', handleViewportChange);
    window.visualViewport?.addEventListener('scroll', handleViewportChange);
    
    return () => {
      window.visualViewport?.removeEventListener('resize', handleViewportChange);
      window.visualViewport?.removeEventListener('scroll', handleViewportChange);
    };
  }, []);

  useEffect(() => {
    if (streamingResponse && scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [streamingResponse]);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentQuestion = question.trim();
    if (!currentQuestion || isThinking) return;
    
    setIsThinking(true);
    setStreamingResponse('');
    setQuestion('');
    inputRef.current?.blur();
    
    try {
      let fullAnswer = '';
      const stream = askFutureSelfStream(currentQuestion, profile, moments, lang);
      
      for await (const chunk of stream) {
        if (isThinking) setIsThinking(false); // Stop "thinking" as soon as first chunk arrives
        fullAnswer += chunk;
        setStreamingResponse(fullAnswer);
      }

      onInteractionSave({ 
        id: crypto.randomUUID(), 
        timestamp: Date.now(), 
        question: currentQuestion, 
        answer: fullAnswer, 
        dominantEmotion: Emotion.CALM 
      });
    } catch (error) {
      alert(lang === 'pt' ? "Erro na consulta." : "Consultation failed.");
      setIsThinking(false);
    }
  };

  return (
    <div className="flex flex-col min-h-[80vh] animate-in fade-in duration-700 relative pb-24">
      <div className="mb-8 text-center">
        <div className="inline-block p-4 rounded-full bg-blue-500/10 mb-4 animate-pulse">
          <svg className="w-12 h-12 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
          </svg>
        </div>
        <h2 className="text-3xl font-bold gradient-text">{t.askFuture}</h2>
        <p className="text-zinc-400 text-sm mt-2 px-4">{t.basedOn.replace('{n}', moments.length.toString())}</p>
      </div>

      <div className="flex-1 space-y-6 mb-20">
        {isThinking && (
          <div className="flex flex-col items-center gap-4 py-12">
            <div className="flex gap-1 animate-bounce text-blue-400 font-bold">...</div>
            <p className="text-zinc-500 text-[10px] uppercase tracking-widest animate-pulse">{t.bridgingTime}</p>
          </div>
        )}

        {streamingResponse && (
          <div ref={scrollRef} className="bg-zinc-900/40 p-6 rounded-3xl border border-blue-500/20 shadow-2xl animate-in slide-in-from-bottom-4">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">{t.futureInsight}</span>
            </div>
            <div className="prose prose-invert prose-sm">
              {streamingResponse.split('\n\n').map((p, i) => (
                <p key={i} className="mb-4 text-zinc-300 leading-relaxed last:mb-0">
                  {p}
                </p>
              ))}
              {!isThinking && streamingResponse.length > 0 && (
                <span className="inline-block w-1 h-4 ml-1 bg-blue-500/50 animate-pulse" />
              )}
            </div>
          </div>
        )}
      </div>

      <div 
        className="fixed left-0 right-0 z-[90] px-4 transition-all duration-200 ease-out pointer-events-none"
        style={{ 
          bottom: `${keyboardOffset > 0 ? keyboardOffset : 0}px`,
          paddingBottom: keyboardOffset > 0 ? '16px' : '80px' 
        }}
      >
        <form 
          onSubmit={handleAsk} 
          className={`max-w-xl mx-auto glass-effect p-3 rounded-[2.5rem] border border-zinc-800 shadow-2xl transition-all pointer-events-auto ${
            isFocused ? 'ring-2 ring-blue-500/30 border-blue-500/50' : ''
          }`}
        >
          <div className="flex gap-2">
            <input 
              ref={inputRef}
              value={question} 
              onChange={(e) => setQuestion(e.target.value)} 
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder={t.placeholderAsk} 
              className="flex-1 bg-zinc-800/50 border-none rounded-2xl px-5 py-4 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-0" 
              required 
              disabled={isThinking && streamingResponse === ''} 
            />
            <button 
              type="submit" 
              disabled={isThinking || !question.trim()} 
              className="w-14 h-14 rounded-2xl flex items-center justify-center bg-blue-600 text-white disabled:bg-zinc-800 disabled:text-zinc-600 active:scale-90 transition-all shadow-lg"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FutureSelf;
