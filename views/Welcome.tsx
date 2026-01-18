
import React, { useState } from 'react';
import { AuthMethod, Language, Moment, FutureInteraction, UserProfile, ThemePreference } from '../types';
import { translations } from '../i18n';

interface WelcomeProps {
  onAuth: (method: AuthMethod, payload?: { 
    email: string; 
    userId: string; 
    moments?: Moment[]; 
    interactions?: FutureInteraction[]; 
    profile?: UserProfile;
    themePreference?: ThemePreference;
    language?: Language;
  }) => void;
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  logoutMessage: string | null;
}

const USERS_DB_KEY = 'selfmirror_users_db';

const Welcome: React.FC<WelcomeProps> = ({ onAuth, lang, onLanguageChange, logoutMessage }) => {
  const t = translations[lang];
  const [mode, setMode] = useState<'welcome' | 'login' | 'signup'>('welcome');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    
    setIsLoading(true);
    setError(null);
    
    setTimeout(() => {
      setIsLoading(false);
      
      const db = JSON.parse(localStorage.getItem(USERS_DB_KEY) || '{}');
      const existingUser = db[email];

      if (mode === 'login') {
        if (!existingUser) {
          setError(lang === 'pt' ? "Usuário não encontrado." : "User not found.");
          return;
        }
        // In a real app we'd verify password, but for this "simple" local version we just allow entry
        onAuth('account', {
          email,
          userId: btoa(email).slice(0, 10),
          moments: existingUser.moments || [],
          interactions: existingUser.interactions || [],
          profile: existingUser.profile || null,
          language: existingUser.language || lang
        });
      } else {
        if (existingUser) {
          setError(lang === 'pt' ? "E-mail já cadastrado." : "Email already registered.");
          return;
        }
        
        const newUser = {
          moments: [],
          interactions: [],
          profile: null,
          language: lang
        };
        db[email] = newUser;
        localStorage.setItem(USERS_DB_KEY, JSON.stringify(db));

        onAuth('account', {
          email,
          userId: btoa(email).slice(0, 10),
          moments: [],
          interactions: []
        });
      }
    }, 1200);
  };

  if (mode === 'welcome') {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-6 py-12 text-center overflow-hidden relative">
        <div className="absolute top-[-20%] left-[-20%] w-[150%] h-[150%] pointer-events-none">
          <div className="absolute top-[10%] left-[10%] w-96 h-96 bg-violet-600/10 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-[10%] right-[10%] w-96 h-96 bg-blue-600/10 rounded-full blur-[120px] animate-pulse delay-700" />
        </div>

        <div className="z-10 max-w-sm w-full animate-in fade-in zoom-in duration-1000">
          <div className="w-24 h-24 mx-auto mb-10 bg-gradient-to-tr from-violet-600 to-blue-500 rounded-[2.5rem] flex items-center justify-center shadow-2xl shadow-violet-900/40 rotate-12">
            <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m0-16c-3.5 0-6.5 3-6.5 8s3 8 6.5 8m0-16c3.5 0 6.5 3 6.5 8s-3 8-6.5 8M9 8c-.5 0-1 .5-1 1.5s.5 2 1 2M15 8c.5 0 1 .5 1 1.5s-.5 2-1 2" />
            </svg>
          </div>

          <h1 className="text-4xl font-black tracking-tight mb-4 bg-gradient-to-r from-white to-zinc-500 bg-clip-text text-transparent">
            SelfMirror
          </h1>
          <p className="text-zinc-400 mb-14 text-sm leading-relaxed uppercase tracking-[0.2em]">
            {lang === 'pt' ? 'Sua jornada em um reflexo' : 'Your journey in a reflection'}
          </p>

          <div className="space-y-4">
            <button
              onClick={() => setMode('signup')}
              className="w-full py-5 bg-white text-zinc-950 font-black rounded-3xl hover:opacity-90 transition-all active:scale-[0.98] shadow-2xl"
            >
              {lang === 'pt' ? 'Começar Jornada' : 'Start Journey'}
            </button>
            <button
              onClick={() => setMode('login')}
              className="w-full py-5 bg-zinc-900 text-zinc-100 font-black rounded-3xl border border-zinc-800 hover:bg-zinc-800 transition-all active:scale-[0.98]"
            >
              {lang === 'pt' ? 'Já tenho conta' : 'I have an account'}
            </button>
          </div>

          <div className="mt-12">
            <button 
                onClick={() => onLanguageChange(lang === 'en' ? 'pt' : 'en')}
                className="px-6 py-2 rounded-full border border-violet-500/30 text-[10px] font-black uppercase tracking-widest text-violet-400 hover:bg-violet-500/10 transition-colors"
            >
                {lang === 'en' ? 'Português' : 'English'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-6 py-12 text-center relative overflow-hidden">
      <div className="z-10 max-w-sm w-full animate-in fade-in slide-in-from-bottom-6 duration-500">
        <button 
          onClick={() => { setMode('welcome'); setError(null); }}
          className="absolute top-0 left-0 text-zinc-500 hover:text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </button>

        <h2 className="text-3xl font-black mb-10 tracking-tight">
          {mode === 'login' ? (lang === 'pt' ? 'Entrar' : 'Sign In') : (lang === 'pt' ? 'Cadastrar' : 'Sign Up')}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6 text-left">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2">{lang === 'pt' ? 'E-MAIL' : 'EMAIL'}</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full py-5 px-6 bg-zinc-900 border border-zinc-800 rounded-3xl text-white focus:outline-none focus:border-violet-500 transition-all"
              placeholder="seu@email.com"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2">{lang === 'pt' ? 'SENHA' : 'PASSWORD'}</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full py-5 px-6 bg-zinc-900 border border-zinc-800 rounded-3xl text-white focus:outline-none focus:border-violet-500 transition-all"
              placeholder="••••••••"
              required
            />
          </div>
          
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl animate-in shake duration-300">
              <p className="text-red-500 text-[10px] font-black uppercase tracking-widest text-center">
                {error}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-5 mt-4 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-black rounded-3xl hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3 shadow-2xl"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (mode === 'login' ? (lang === 'pt' ? 'Entrar' : 'Sign In') : (lang === 'pt' ? 'Continuar' : 'Continue'))}
          </button>
        </form>

        <p className="mt-10 text-[10px] font-black text-zinc-500 uppercase tracking-widest">
          {mode === 'login' ? (lang === 'pt' ? 'Novo por aqui?' : 'New here?') : (lang === 'pt' ? 'Já tem uma conta?' : 'Already have an account?')}{' '}
          <button 
            onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(null); }}
            className="text-violet-400 hover:text-violet-300 transition-colors"
          >
            {mode === 'login' ? (lang === 'pt' ? 'Cadastre-se' : 'Sign Up') : (lang === 'pt' ? 'Faça Login' : 'Log In')}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Welcome;
