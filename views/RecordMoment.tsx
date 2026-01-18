
import React, { useState, useRef, useEffect } from 'react';
import { Moment, Emotion, Theme, Language } from '../types';
import { analyzeMoment, analyzeAudioMoment } from '../services/geminiService';
import { translations } from '../i18n';
import { MOMENT_COLORS } from '../constants';

interface RecordMomentProps {
  onSave: (moment: Moment) => void;
  onCancel: () => void;
  lang: Language;
}

const RecordMoment: React.FC<RecordMomentProps> = ({ onSave, onCancel, lang }) => {
  const [content, setContent] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [inputType, setInputType] = useState<'text' | 'audio'>('text');
  const [selectedColor, setSelectedColor] = useState(MOMENT_COLORS[0].value);
  
  // Audio states
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [timer, setTimer] = useState(0);
  
  // Camera/Photo states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<number | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const t = translations[lang];

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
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
          console.error("Camera failed", err);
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

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      mediaRecorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorder.start();
      setIsRecording(true);
      setTimer(0);
      timerIntervalRef.current = window.setInterval(() => setTimer(prev => prev + 1), 1000);
    } catch (err) {
      alert(t.micPermissionDenied);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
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
        setPhotoUrl(canvas.toDataURL('image/jpeg', 0.8));
        setIsCameraActive(false);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setPhotoUrl(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isAnalyzing) return;

    if (inputType === 'text' && !content.trim() && !photoUrl) {
      alert(t.noTextOrPhoto);
      return;
    }

    setIsAnalyzing(true);
    try {
      if (inputType === 'text') {
        const imageBase64 = photoUrl ? photoUrl.split(',')[1] : undefined;
        const analysis = await analyzeMoment(content, lang, imageBase64);
        onSave({
          id: crypto.randomUUID(),
          timestamp: Date.now(),
          content: content.trim(),
          type: 'text',
          emotion: analysis.emotion,
          theme: analysis.theme,
          psychologicalTrait: analysis.trait,
          imageUrl: photoUrl || undefined,
          color: selectedColor
        });
      } else {
        if (!audioBlob || timer < 1) return;
        const base64 = await blobToBase64(audioBlob);
        const analysis = await analyzeAudioMoment(base64, audioBlob.type, lang);
        onSave({
          id: crypto.randomUUID(),
          timestamp: Date.now(),
          content: analysis.content,
          type: 'audio',
          emotion: analysis.emotion,
          theme: analysis.theme,
          psychologicalTrait: analysis.trait,
          imageUrl: photoUrl || undefined,
          color: selectedColor
        });
      }
    } catch (error) {
      alert(t.errorProcessing);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-6 duration-500 max-w-md mx-auto pb-12">
      <div className="mb-8 flex items-center justify-between px-1">
        <div>
          <h2 className="text-3xl font-black tracking-tight">{t.recordMoment}</h2>
          <p className="text-zinc-500 text-[9px] font-black uppercase tracking-widest mt-1">{t.captureEssence}</p>
        </div>
        <button onClick={onCancel} className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500 active:scale-90 transition-all">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>

      <div className="flex gap-4 mb-8">
        <button 
          onClick={() => setInputType('text')}
          className={`flex-1 py-4 rounded-2xl border flex items-center justify-center gap-2 transition-all font-black uppercase text-[10px] tracking-widest ${
            inputType === 'text' ? 'bg-white border-white text-zinc-950 shadow-xl' : 'bg-zinc-900/50 border-zinc-800 text-zinc-500'
          }`}
        >
          {t.text}
        </button>
        <button 
          onClick={() => setInputType('audio')}
          className={`flex-1 py-4 rounded-2xl border flex items-center justify-center gap-2 transition-all font-black uppercase text-[10px] tracking-widest ${
            inputType === 'audio' ? 'bg-white border-white text-zinc-950 shadow-xl' : 'bg-zinc-900/50 border-zinc-800 text-zinc-500'
          }`}
        >
          {t.audio}
        </button>
      </div>

      {/* Photo Attachment UI */}
      <div className="mb-8 group">
        {!isCameraActive && !photoUrl && (
          <div className="flex gap-4">
            <button 
              type="button"
              onClick={() => setIsCameraActive(true)}
              className="flex-1 py-8 border-2 border-dashed border-zinc-800 rounded-[2rem] flex flex-col items-center justify-center gap-4 text-zinc-500 hover:text-violet-400 hover:border-violet-500/50 transition-all text-[11px] font-black uppercase tracking-[0.2em] bg-zinc-900/30 active:scale-95"
            >
              <div className="w-12 h-12 rounded-2xl bg-zinc-800 flex items-center justify-center group-hover:bg-violet-500/10 transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              </div>
              {t.takePhoto}
            </button>
            <button 
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 py-8 border-2 border-dashed border-zinc-800 rounded-[2rem] flex flex-col items-center justify-center gap-4 text-zinc-500 hover:text-blue-400 hover:border-blue-500/50 transition-all text-[11px] font-black uppercase tracking-[0.2em] bg-zinc-900/30 active:scale-95"
            >
              <div className="w-12 h-12 rounded-2xl bg-zinc-800 flex items-center justify-center group-hover:bg-blue-500/10 transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
              </div>
              {t.uploadGallery}
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
          </div>
        )}

        {isCameraActive && (
          <div className="relative rounded-[2.5rem] overflow-hidden bg-black aspect-square flex items-center justify-center border border-zinc-800 shadow-2xl animate-in fade-in zoom-in-95">
            <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`} />
            <div className="absolute top-4 right-4 flex gap-2">
              <button type="button" onClick={() => setFacingMode(prev => prev === 'user' ? 'environment' : 'user')} className="bg-zinc-950/60 backdrop-blur-xl text-white p-4 rounded-2xl border border-white/10 active:scale-90 transition-all">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
              </button>
            </div>
            <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-8">
              <button type="button" onClick={capturePhoto} className="w-20 h-20 bg-white rounded-full border-8 border-zinc-950 active:scale-90 shadow-2xl transition-all" />
              <button type="button" onClick={() => setIsCameraActive(false)} className="bg-zinc-950/60 backdrop-blur-xl text-white px-8 h-20 rounded-[1.5rem] border border-white/10 font-black uppercase text-xs tracking-widest active:scale-90 transition-all">{t.cameraClose}</button>
            </div>
          </div>
        )}

        {photoUrl && (
          <div className="relative rounded-[2.5rem] overflow-hidden border border-zinc-800 shadow-2xl animate-in zoom-in-95 group/preview">
            <img src={photoUrl} alt="Preview" className="w-full h-72 object-cover" />
            <div className="absolute top-4 right-4 flex gap-2">
              <button type="button" onClick={() => setPhotoUrl(null)} className="bg-zinc-950/80 backdrop-blur-md p-4 rounded-2xl text-white hover:bg-red-500 transition-all shadow-xl active:scale-90">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            </div>
          </div>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {inputType === 'text' ? (
        <form onSubmit={handleSubmit} className="space-y-8 animate-in slide-in-from-bottom-2">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={t.placeholderRecord}
            className="w-full h-56 bg-zinc-900 border border-zinc-800 rounded-[2.5rem] p-8 text-zinc-100 focus:outline-none focus:ring-4 focus:ring-violet-500/10 focus:border-violet-500 transition-all resize-none shadow-inner text-base leading-relaxed"
          />

          <div className="flex items-center gap-4 px-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">{t.accentLabel}:</span>
            <div className="flex gap-3">
              {MOMENT_COLORS.map(c => (
                <button 
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedColor(c.value)}
                  className={`w-6 h-6 rounded-full border-2 transition-all ${selectedColor === c.value ? 'border-white scale-125' : 'border-transparent'}`}
                  style={{ backgroundColor: c.value.includes('bg-') ? '' : c.value }}
                >
                  <div className={`w-full h-full rounded-full ${c.value.split(' ')[0]}`} />
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isAnalyzing || (!content.trim() && !photoUrl)}
            className="w-full py-6 rounded-[2rem] font-black text-lg transition-all bg-gradient-to-r from-violet-600 to-indigo-600 text-white disabled:opacity-30 shadow-2xl active:scale-95 flex items-center justify-center gap-3"
          >
            {isAnalyzing ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                {t.aiMirroring}
              </>
            ) : t.saveMoment}
          </button>
        </form>
      ) : (
        <div className="space-y-10 flex flex-col items-center py-10 bg-zinc-900/40 rounded-[3rem] border border-zinc-800/50 p-10 shadow-inner animate-in slide-in-from-bottom-2">
          <div className="text-center relative">
            <span className="text-6xl font-black text-white tabular-nums tracking-tighter drop-shadow-2xl">{formatTime(timer)}</span>
            <p className="text-zinc-500 text-[10px] mt-4 uppercase font-black tracking-[0.3em]">{isRecording ? t.recording : t.startRecording}</p>
          </div>

          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            className={`w-28 h-28 rounded-full flex items-center justify-center transition-all shadow-2xl active:scale-90 border-4 border-zinc-950 ${isRecording ? 'bg-red-600 animate-pulse' : 'bg-violet-600'}`}
          >
            {isRecording ? <div className="w-8 h-8 bg-white rounded-lg" /> : <div className="w-6 h-6 bg-white rounded-full" />}
          </button>

          {audioUrl && !isRecording && (
            <div className="w-full space-y-6 animate-in zoom-in-95">
              <audio ref={audioPreviewRef} src={audioUrl} className="hidden" />
              <div className="flex gap-4">
                <button type="button" onClick={() => audioPreviewRef.current?.play()} className="flex-1 py-5 bg-zinc-800 border border-zinc-700 rounded-2xl text-zinc-300 font-black uppercase text-xs tracking-widest active:scale-95 transition-all">{t.playAudio}</button>
                <button type="button" onClick={() => setAudioUrl(null)} className="flex-1 py-5 bg-zinc-800 border border-zinc-700 rounded-2xl text-zinc-300 font-black uppercase text-xs tracking-widest active:scale-95 transition-all">{t.rerecord}</button>
              </div>
              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={isAnalyzing}
                className="w-full py-6 rounded-[2rem] font-black text-lg bg-gradient-to-r from-violet-600 to-indigo-600 text-white active:scale-95 shadow-2xl"
              >
                {isAnalyzing ? t.aiMirroring : t.saveMoment}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RecordMoment;
