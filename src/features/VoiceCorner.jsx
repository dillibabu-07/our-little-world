import { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, Square, Upload, Trash2, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';
import { listVoices, uploadVoice, deleteVoice, formatDisplayTimestamp } from '../lib/sharedStore';

function pickAudioMime() {
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  for (const type of candidates) {
    if (window.MediaRecorder?.isTypeSupported?.(type)) return type;
  }
  return '';
}

export default function VoiceCorner() {
  const { activePerson, authenticated } = useAuth();
  const [voices, setVoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [previewUrl, setPreviewUrl] = useState('');
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const rows = await listVoices();
      setVoices(rows);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load voice messages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) load();
  }, [authenticated, load]);

  useVisibilityRefresh(load, authenticated, 30000);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const startRecording = async () => {
    setError('');
    setNotice('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickAudioMime();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const type = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type });
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setRecordedBlob(blob);
        setPreviewUrl(URL.createObjectURL(blob));
      };
      mediaRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSec(0);
      timerRef.current = setInterval(() => setRecordSec((s) => s + 1), 1000);
    } catch (err) {
      setError(
        err?.name === 'NotAllowedError'
          ? 'Microphone permission denied. Please allow microphone access in your browser settings.'
          : err?.message || 'Could not start recording.'
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRef.current && mediaRef.current.state !== 'inactive') {
      mediaRef.current.stop();
    }
    setRecording(false);
  };

  const discardPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setRecordedBlob(null);
    setRecordSec(0);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!recordedBlob || !title.trim() || uploading) return;
    setUploading(true);
    setError('');
    try {
      const ext = recordedBlob.type.includes('mp4') ? 'm4a' : recordedBlob.type.includes('ogg') ? 'ogg' : 'webm';
      const file = new File([recordedBlob], `voice_${Date.now()}.${ext}`, {
        type: recordedBlob.type || 'audio/webm',
      });
      const created = await uploadVoice({
        file,
        title: title.trim(),
        description: description.trim(),
        duration_sec: recordSec,
        added_by: activePerson,
      });
      setVoices((prev) => [created, ...prev]);
      discardPreview();
      setTitle('');
      setDescription('');
      setNotice('Voice message saved securely! 🎙️');
      setTimeout(() => setNotice(''), 3500);
    } catch (err) {
      setError(err?.message || 'Could not upload voice message.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (v) => {
    setError('');
    try {
      await deleteVoice(v);
      setVoices((prev) => prev.filter((x) => x.id !== v.id));
    } catch (err) {
      setError(err?.message || 'Could not delete voice message.');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start justify-between gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
          <span className="flex items-start gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</span>
          <button type="button" onClick={load} className="inline-flex items-center gap-1 underline font-semibold cursor-pointer shrink-0">
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        </div>
      )}
      {notice && (
        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/35 rounded-2xl px-4 py-2">
          {notice}
        </p>
      )}

      {/* Recorder */}
      <div className="scrap-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-serif-display text-lg font-bold text-[var(--text-primary)]">
              Record a Voice Note
            </h4>
            <p className="text-xs text-[var(--text-muted)]">
              Stored privately in Supabase Storage with signed playback links.
            </p>
          </div>
          {recording && (
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-600">
              <span className="flex items-end gap-0.5 h-4">
                <span className="w-1 bg-rose-500 rounded-full animate-pulse h-2" />
                <span className="w-1 bg-pink-500 rounded-full animate-pulse h-4" />
                <span className="w-1 bg-purple-500 rounded-full animate-pulse h-3" />
              </span>
              <span>Recording {recordSec}s</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          {!recording ? (
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs sm:text-sm font-semibold cursor-pointer shadow-sm"
            >
              <Mic className="w-4 h-4" /> Start Recording
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-500 text-white text-xs sm:text-sm font-semibold cursor-pointer shadow-sm"
            >
              <Square className="w-4 h-4 fill-white" /> Stop ({recordSec}s)
            </button>
          )}
        </div>

        {previewUrl && (
          <form onSubmit={handleSave} className="rounded-2xl bg-[var(--bg-soft)] p-4 space-y-3 border border-pink-200/60">
            <audio controls src={previewUrl} className="w-full" />
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Voice note title"
              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#221620] border border-pink-200/70 text-sm text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description (optional)"
              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#221620] border border-pink-200/70 text-sm text-[var(--text-primary)]"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-pink-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                {uploading ? 'Uploading...' : 'Save Voice Note'}
              </button>
              <button type="button" onClick={discardPreview} className="px-3 py-2 text-xs text-[var(--text-muted)] cursor-pointer">
                Discard
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Saved List */}
      <div className="space-y-3">
        <h4 className="font-serif-display text-lg font-semibold text-[var(--text-primary)]">
          Shared Voice Notes ({voices.length})
        </h4>
        {loading ? (
          <p className="text-xs text-[var(--text-muted)]">Loading voice notes...</p>
        ) : voices.length === 0 ? (
          <div className="scrap-card p-6 text-center text-xs text-[var(--text-secondary)]">
            No voice notes recorded yet. Leave the first little voice message above!
          </div>
        ) : (
          voices.map((v) => (
            <div key={v.id} className="scrap-card p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-[var(--text-primary)] break-words">{v.title}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    By {v.added_by} · {formatDisplayTimestamp(v.created_at)}
                    {v.duration_sec ? ` · ${v.duration_sec}s` : ''}
                  </p>
                </div>
                {v.added_by === activePerson && (
                  <button
                    type="button"
                    onClick={() => handleDelete(v)}
                    className="p-1.5 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                    aria-label="Delete own recording"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              {v.description && (
                <p className="text-xs text-[var(--text-secondary)] break-words">{v.description}</p>
              )}
              {v.audio_url ? (
                <audio controls src={v.audio_url} className="w-full" preload="none" />
              ) : (
                <p className="text-[11px] text-rose-500">Playback URL unavailable.</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
