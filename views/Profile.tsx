
import React, { useState, useRef, useEffect } from 'react';
import { UserProfile, Language, HonestyLevel } from '../types';
import { VALUES_OPTIONS, AVATAR_OPTIONS } from '../constants';
import { translations } from '../i18n';

interface ProfileProps {
  initialProfile: UserProfile | null;
  onSave: (profile: UserProfile) => void;
  onReset: () => void;
  lang: Language;
}

const Profile: React.FC<ProfileProps> = ({ initialProfile, onSave, onReset, lang }) => {
  const t = translations[lang];

  const [name, setName] = useState(initialProfile?.name || '');
  const [age, setAge] = useState(initialProfile?.age || '');
  const [goals, setGoals] = useState(initialProfile?.goals || '');
  const [honestyLevel, setHonestyLevel] = useState<HonestyLevel>(initialProfile?.honestyLevel || 'direct');
  const [selectedValues, setSelectedValues] = useState<string[]>(initialProfile?.values || []);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(initialProfile?.profilePhotoUrl || null);
  const [avatar, setAvatar] = useState(initialProfile?.avatar || AVATAR_OPTIONS[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Camera states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      stopCameraInternal();
    };
  }, []);

  useEffect(() => {
    if (isCameraActive) {
      const initCamera = async () => {
        try {
          if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
          }
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: facingMode } 
          });
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch (err) {
          console.error("Camera access failed", err);
          if (facingMode === 'environment') {
            setFacingMode('user');
          } else {
            alert(t.cameraPermissionDenied);
            setIsCameraActive(false);
          }
        }
      };
      initCamera();
    } else {
      stopCameraInternal();
    }
  }, [isCameraActive, facingMode]);

  const stopCameraInternal = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (context) {
        canvas.width = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        setProfilePhotoUrl(canvas.toDataURL('image/jpeg', 0.8));
        setIsCameraActive(false);
      }
    }
  };

  const toggleValue = (val: string) => {
    setSelectedValues(prev => 
      prev.includes(val) ? prev.filter(v => v !== val) : [...prev, val]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !age || !goals.trim() || selectedValues.length < 3) {
      alert(t.validationError);
      return;
    }
    setIsSubmitting(true);
    onSave({ 
      name, 
      age, 
      goals, 
      values: selectedValues, 
      honestyLevel,
      profilePhotoUrl: profilePhotoUrl || undefined,
      avatar
    });
    setIsSubmitting(false);
  };

  // Fixed truncated JSX and added default export
  return (
    <div className="animate-in fade-in duration-500 pb-20">
      <div className="mb-8 flex items-center justify-between px-1">
        <div>
          <h2 className="text-3xl font-black tracking-tight">{t.mirrorProfileHeader}</h2>
          <p className="text-zinc-500 text-[9px] font-black uppercase tracking-widest mt-1">{t.mirrorIdentity}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Avatar/Photo Section */}
        <div className="flex flex-col items-center gap-6 py-6 bg-zinc-900/40 rounded-[2.5rem] border border-zinc-800/50 shadow-inner">
          <div className="relative group">
            <div className="w-24 h-24 rounded-[2rem] bg-zinc-800 border-2 border-zinc-700 flex items-center justify-center text-5xl overflow-hidden shadow-2xl">
              {profilePhotoUrl ? (
                <img src={profilePhotoUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span>{avatar}</span>
              )}
            </div>
            <button 
              type="button"
              onClick={() => setIsCameraActive(true)}
              className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-lg active:scale-90 transition-all border-4 border-zinc-900"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </button>
          </div>

          <div className="flex flex-wrap justify-center gap-2 px-4">
            {AVATAR_OPTIONS.map(a => (
              <button 
                key={a}
                type="button"
                onClick={() => { setAvatar(a); setProfilePhotoUrl(null); }}
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all ${avatar === a && !profilePhotoUrl ? 'bg-violet-600/20 border-violet-500 border-2 scale-110' : 'bg-zinc-800/50 border border-zinc-700'}`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        {/* Camera UI Overlay */}
        {isCameraActive && (
          <div className="fixed inset-0 z-[200] bg-black/95 flex flex-col items-center justify-center p-6 animate-in fade-in duration-300">
            <div className="relative w-full max-w-sm rounded-[2.5rem] overflow-hidden bg-black aspect-square shadow-2xl border border-zinc-800">
              <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`} />
              <div className="absolute top-4 right-4">
                <button type="button" onClick={() => setFacingMode(prev => prev === 'user' ? 'environment' : 'user')} className="bg-zinc-950/60 backdrop-blur-xl text-white p-4 rounded-2xl active:scale-90 transition-all border border-white/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                </button>
              </div>
              <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-6">
                <button type="button" onClick={capturePhoto} className="w-20 h-20 bg-white rounded-full border-8 border-zinc-950 active:scale-90 shadow-2xl transition-all" />
                <button type="button" onClick={() => setIsCameraActive(false)} className="bg-zinc-950/60 backdrop-blur-xl text-white px-8 h-20 rounded-2xl border border-white/10 font-black uppercase text-xs tracking-widest active:scale-90">{t.cameraClose}</button>
              </div>
            </div>
          </div>
        )}

        <canvas ref={canvasRef} className="hidden" />

        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 space-y-2">
              <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-1">{t.nameLabel}</label>
              <input value={name} onChange={e => setName(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl px-5 py-4 text-zinc-100 focus:border-violet-500 outline-none transition-all" placeholder="John Doe" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-1">{t.ageLabel}</label>
              <input value={age} onChange={e => setAge(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl px-5 py-4 text-zinc-100 focus:border-violet-500 outline-none transition-all text-center" placeholder="25" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-1">{t.goalsLabel}</label>
            <textarea value={goals} onChange={e => setGoals(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-3xl px-5 py-4 text-zinc-100 focus:border-violet-500 outline-none transition-all h-32 resize-none" placeholder={t.goalsPlaceholder} />
          </div>

          <div className="space-y-4">
            <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-1 block">{t.valuesLabel}</label>
            <div className="flex flex-wrap gap-2">
              {VALUES_OPTIONS[lang].map(val => (
                <button 
                  key={val}
                  type="button"
                  onClick={() => toggleValue(val)}
                  className={`px-4 py-2 rounded-full text-[11px] font-bold transition-all border ${selectedValues.includes(val) ? 'bg-violet-600 border-violet-500 text-white shadow-lg' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-1 block">{t.toneLabel}</label>
            <div className="grid grid-cols-3 gap-3">
              {(['gentle', 'direct', 'brutal'] as HonestyLevel[]).map(level => (
                <button 
                  key={level}
                  type="button"
                  onClick={() => setHonestyLevel(level)}
                  className={`py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest border transition-all ${honestyLevel === level ? 'bg-white text-zinc-950 border-white shadow-xl' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}
                >
                  {t[level]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-6 space-y-4">
          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full py-6 rounded-3xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-black text-lg shadow-2xl active:scale-95 transition-all"
          >
            {initialProfile ? t.updateIdentity : t.createMirror}
          </button>
          
          {initialProfile && (
            <button 
              type="button"
              onClick={onReset}
              className="w-full py-6 rounded-3xl bg-zinc-900 border border-zinc-800 text-red-500 font-black text-xs uppercase tracking-widest active:scale-95 transition-all"
            >
              {t.destroyData}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default Profile;
