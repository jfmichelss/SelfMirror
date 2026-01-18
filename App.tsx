
import React, { useState, useEffect } from 'react';
import { AppState, UserProfile, Moment, FutureInteraction, Language, AuthMethod } from './types';
import Header from './components/Header';
import Home from './views/Home';
import RecordMoment from './views/RecordMoment';
import FutureSelf from './views/FutureSelf';
import ProfileView from './views/Profile';
import Welcome from './views/Welcome';
import { translations } from './i18n';

const SESSION_KEY = 'selfmirror_session';
const USERS_DB_KEY = 'selfmirror_users_db';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(() => {
    const session = localStorage.getItem(SESSION_KEY);
    if (session) {
      const { email } = JSON.parse(session);
      const db = JSON.parse(localStorage.getItem(USERS_DB_KEY) || '{}');
      const userData = db[email];
      if (userData) {
        return {
          isAuthenticated: true,
          userEmail: email,
          profile: userData.profile || null,
          moments: userData.moments || [],
          interactions: userData.interactions || [],
          language: userData.language || 'pt',
          hasCompletedOnboarding: true
        };
      }
    }
    return {
      isAuthenticated: false,
      userEmail: null,
      profile: null,
      moments: [],
      interactions: [],
      language: 'pt',
      hasCompletedOnboarding: false
    };
  });

  const [currentView, setCurrentView] = useState<'home' | 'record' | 'ask' | 'profile'>('home');
  const [notification, setNotification] = useState<string | null>(null);

  const t = translations[appState.language];

  const DEFAULT_PROFILE: UserProfile = {
    name: t.defaultUserName,
    age: "25",
    goals: t.defaultUserGoals,
    values: t.defaultUserValues,
    honestyLevel: "direct",
    avatar: '👤'
  };

  // Sync current user data to the "database" whenever state changes
  useEffect(() => {
    if (appState.isAuthenticated && appState.userEmail) {
      const db = JSON.parse(localStorage.getItem(USERS_DB_KEY) || '{}');
      db[appState.userEmail] = {
        profile: appState.profile,
        moments: appState.moments,
        interactions: appState.interactions,
        language: appState.language
      };
      localStorage.setItem(USERS_DB_KEY, JSON.stringify(db));
      localStorage.setItem(SESSION_KEY, JSON.stringify({ email: appState.userEmail }));
    }
  }, [appState]);

  const notify = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleAuth = (method: AuthMethod, payload?: any) => {
    if (method === 'guest') {
      setAppState(prev => ({ ...prev, isAuthenticated: true, userEmail: 'guest' }));
    } else if (payload) {
      setAppState({
        isAuthenticated: true,
        userEmail: payload.email,
        profile: payload.profile || null,
        moments: payload.moments || [],
        interactions: payload.interactions || [],
        language: payload.language || appState.language,
        hasCompletedOnboarding: true
      });
    }
    notify(t.welcomeBack);
  };

  const handleLogout = () => {
    localStorage.removeItem(SESSION_KEY);
    setAppState({
      isAuthenticated: false,
      userEmail: null,
      profile: null,
      moments: [],
      interactions: [],
      language: appState.language,
      hasCompletedOnboarding: false
    });
  };

  const updateProfile = (profile: UserProfile) => {
    setAppState(prev => ({ ...prev, profile }));
    notify(t.profileUpdated);
  };

  const setLanguage = (language: Language) => {
    setAppState(prev => ({ ...prev, language }));
  };

  const addMoment = (moment: Moment) => {
    setAppState(prev => ({ ...prev, moments: [moment, ...prev.moments] }));
    notify(t.momentSaved);
    setCurrentView('home');
  };

  const addInteraction = (interaction: FutureInteraction) => {
    setAppState(prev => ({ ...prev, interactions: [interaction, ...prev.interactions] }));
  };

  const resetData = () => {
    if (confirm(t.confirmReset)) {
      setAppState(prev => ({ 
        ...prev,
        profile: null, 
        moments: [], 
        interactions: []
      }));
      setCurrentView('home');
    }
  };

  if (!appState.isAuthenticated) {
    return (
      <Welcome 
        onAuth={handleAuth} 
        lang={appState.language} 
        onLanguageChange={setLanguage} 
        logoutMessage={null} 
      />
    );
  }

  const renderView = () => {
    switch (currentView) {
      case 'home':
        return <Home moments={appState.moments} interactions={appState.interactions} onAddMoment={() => setCurrentView('record')} lang={appState.language} />;
      case 'record':
        return <RecordMoment onSave={addMoment} onCancel={() => setCurrentView('home')} lang={appState.language} />;
      case 'ask':
        return <FutureSelf profile={appState.profile || DEFAULT_PROFILE} moments={appState.moments} onInteractionSave={addInteraction} lang={appState.language} />;
      case 'profile':
        return <ProfileView initialProfile={appState.profile} onSave={updateProfile} onReset={resetData} lang={appState.language} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-24 selection:bg-violet-500/30">
      <Header 
        onNavigate={setCurrentView} 
        currentView={currentView} 
        isProfileSet={true}
        language={appState.language}
        onLanguageChange={setLanguage}
        userAvatar={appState.profile?.avatar || DEFAULT_PROFILE.avatar}
      />
      
      {/* Notifications */}
      {notification && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[200] animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="bg-zinc-900 border border-zinc-800 text-white px-6 py-3 rounded-full shadow-2xl flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-violet-500 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-widest">{notification}</span>
          </div>
        </div>
      )}

      <main className="max-w-xl mx-auto px-4 pt-6 transition-all duration-500 ease-out">
        <div key={currentView} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
          {renderView()}
        </div>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 glass-effect border-t border-zinc-800 flex justify-around py-3 px-2 z-[100] safe-area-bottom">
        <NavButton active={currentView === 'home'} onClick={() => setCurrentView('home')} icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>} label={t.home} />
        <NavButton active={currentView === 'record'} onClick={() => setCurrentView('record')} icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>} label={t.log} />
        <NavButton active={currentView === 'ask'} onClick={() => setCurrentView('ask')} icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>} label={t.future} />
        <NavButton active={currentView === 'profile'} onClick={() => setCurrentView('profile')} icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>} label={t.profile} />
      </nav>

      {/* Logout helper for testing */}
      <button 
        onClick={handleLogout}
        className="fixed bottom-24 right-4 w-10 h-10 bg-zinc-900 border border-zinc-800 rounded-full flex items-center justify-center text-zinc-500 hover:text-red-500 transition-colors z-[110]"
        title="Logout"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
      </button>
    </div>
  );
};

const NavButton: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string }> = ({ active, onClick, icon, label }) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${active ? 'text-violet-400 scale-110' : 'text-zinc-500 hover:text-zinc-400'}`}>
    <div className={`transition-transform duration-300 ${active ? 'translate-y-[-2px]' : ''}`}>
      {icon}
    </div>
    <span className="text-[9px] font-bold uppercase tracking-widest">{label}</span>
  </button>
);

export default App;
