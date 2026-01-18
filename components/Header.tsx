
import React from 'react';
import { Language } from '../types';
import { translations } from '../i18n';

interface HeaderProps {
  onNavigate: (view: 'home' | 'record' | 'ask' | 'profile') => void;
  currentView: string;
  isProfileSet: boolean;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  userAvatar?: string;
}

const Header: React.FC<HeaderProps> = ({ onNavigate, currentView, isProfileSet, language, onLanguageChange, userAvatar }) => {
  const t = translations[language];

  return (
    <header className="sticky top-0 z-40 w-full glass-effect px-4 py-3 flex items-center justify-between border-b border-zinc-800 transition-all duration-300">
      <div className="flex items-center gap-2 cursor-pointer active:scale-95 transition-transform" onClick={() => isProfileSet && onNavigate('home')}>
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 to-blue-500 flex items-center justify-center shadow-lg shadow-violet-500/20">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m0-16c-3.5 0-6.5 3-6.5 8s3 8 6.5 8m0-16c3.5 0 6.5 3 6.5 8s-3 8-6.5 8M9 8c-.5 0-1 .5-1 1.5s.5 2 1 2M15 8c.5 0 1 .5 1 1.5s-.5 2-1 2" />
          </svg>
        </div>
        <div className="flex flex-col -space-y-1">
          <h1 className="text-xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-500">SelfMirror</h1>
          <span className="text-[8px] font-black uppercase tracking-[0.3em] text-violet-500/80 pl-0.5">{t.coreVersion}</span>
        </div>
      </div>
      
      <div className="flex items-center gap-3">
        <button 
          onClick={() => onLanguageChange(language === 'en' ? 'pt' : 'en')}
          className="text-[9px] font-black bg-zinc-900/50 hover:bg-zinc-800 text-zinc-400 px-3 py-1.5 rounded-xl border border-zinc-800 uppercase transition-all active:scale-90"
        >
          {language === 'en' ? 'PT' : 'EN'}
        </button>
        <button 
          onClick={() => onNavigate('profile')}
          className="w-10 h-10 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xl shadow-inner active:scale-90 transition-all overflow-hidden"
        >
          {userAvatar || '👤'}
        </button>
      </div>
    </header>
  );
};

export default Header;
