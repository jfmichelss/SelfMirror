
import React, { useState } from 'react';
import { Moment, FutureInteraction, Language } from '../types';
import { EMOTION_MAP, THEME_ICONS } from '../constants';
import { translations } from '../i18n';

interface HomeProps {
  moments: Moment[];
  interactions: FutureInteraction[];
  onAddMoment: () => void;
  lang: Language;
}

const Home: React.FC<HomeProps> = ({ moments, interactions, onAddMoment, lang }) => {
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const t = translations[lang];

  if (moments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center pt-20 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="w-24 h-24 mb-8 bg-zinc-900/50 rounded-[2.5rem] flex items-center justify-center text-4xl shadow-inner border border-zinc-800">🌱</div>
        <h2 className="text-2xl font-black mb-3">{t.beginJourney}</h2>
        <p className="text-zinc-500 mb-10 max-w-xs text-sm leading-relaxed">{t.logFirst}</p>
        <button 
          onClick={onAddMoment} 
          className="bg-white text-zinc-950 font-black py-4 px-10 rounded-full transition-all shadow-xl active:scale-95"
        >
          {t.registerFirst}
        </button>
      </div>
    );
  }

  const timelineItems = [
    ...moments.map(m => ({ ...m, timelineType: 'moment' as const })),
    ...interactions.map(i => ({ ...i, timelineType: 'interaction' as const }))
  ].sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      {/* Photo Preview Overlay */}
      {previewImage && (
        <div 
          className="fixed inset-0 z-[300] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-4 animate-in fade-in duration-300"
          onClick={() => setPreviewImage(null)}
        >
          <div className="absolute top-10 right-10 text-white cursor-pointer active:scale-90 transition-transform">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <img src={previewImage} alt="Full screen preview" className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl animate-in zoom-in-95 duration-500" />
        </div>
      )}

      <div className="flex justify-between items-end px-1">
        <div>
          <h2 className="text-3xl font-black tracking-tight">{t.timeline}</h2>
          <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest mt-1">{t.reflections}</p>
        </div>
        <div className="text-[10px] font-black text-violet-400 bg-violet-500/10 px-4 py-2 rounded-full border border-violet-500/20 uppercase tracking-[0.2em]">
          {moments.length} {t.entries}
        </div>
      </div>

      <div className="relative border-l border-zinc-800/50 ml-4 pl-8 space-y-10">
        {timelineItems.map((item) => (
          <div key={item.id} className="relative">
            {/* Timeline dot */}
            <div className={`absolute -left-[41px] top-1 w-5 h-5 rounded-full border-4 border-zinc-950 flex items-center justify-center z-10 transition-all duration-500 ${item.timelineType === 'moment' ? 'bg-violet-600 scale-100' : 'bg-blue-600 scale-90'}`} />
            
            <div className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] mb-3 opacity-60">
              {new Date(item.timestamp).toLocaleDateString(lang === 'pt' ? 'pt-BR' : 'en-US', { 
                month: 'short', 
                day: 'numeric', 
                hour: '2-digit', 
                minute: '2-digit' 
              })}
            </div>

            {item.timelineType === 'moment' ? (
              <div className={`group border border-zinc-800/50 overflow-hidden rounded-[2.5rem] hover:border-violet-500/30 transition-all duration-300 shadow-xl flex flex-col ${item.color || 'bg-zinc-900/40'}`}>
                {(item as Moment).imageUrl && (
                  <div className="w-full h-40 overflow-hidden cursor-pointer active:opacity-80 transition-opacity" onClick={() => setPreviewImage((item as Moment).imageUrl!)}>
                    <img src={(item as Moment).imageUrl} alt="Captured" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  </div>
                )}
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-xl bg-zinc-950/40 w-10 h-10 rounded-2xl flex items-center justify-center shadow-inner">{EMOTION_MAP[(item as Moment).emotion]}</span>
                    <div className="flex flex-col">
                      <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{(item as Moment).theme}</span>
                      <span className="text-sm">{(item as Moment).theme}</span>
                    </div>
                  </div>
                  {(item as Moment).content && (
                    <p className="text-zinc-300 text-sm leading-relaxed mb-5">
                      {(item as Moment).content}
                    </p>
                  )}
                  <div className="flex items-start gap-3 pt-4 border-t border-zinc-800/50">
                    <div className="mt-1 w-1.5 h-1.5 rounded-full bg-violet-500 shrink-0" />
                    <span className="text-[10px] font-medium text-zinc-500 leading-tight">{(item as Moment).psychologicalTrait}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-blue-900/10 border border-blue-500/20 p-6 rounded-[2.5rem] shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 blur-[40px] rounded-full -translate-y-1/2 translate-x-1/2" />
                <div className="flex items-center gap-2 mb-3 relative">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em]">{t.futureInsight}</span>
                </div>
                <div className="space-y-4 relative">
                  <div className="text-xs text-zinc-400 bg-zinc-950/20 p-3 rounded-2xl border border-white/5">
                    <span className="font-black text-blue-500 mr-2">{t.questionPrefix}</span> 
                    {(item as FutureInteraction).question}
                  </div>
                  <p className="text-zinc-300 text-sm leading-relaxed italic opacity-80">
                    {(item as FutureInteraction).answer.split('\n')[0]}...
                  </p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Home;
