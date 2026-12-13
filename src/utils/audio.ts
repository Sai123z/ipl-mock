import type { TeamCode, VoiceLanguage, VoiceTone } from '../types/auction';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(sfxEnabled: boolean): AudioContext | null {
  if (!sfxEnabled || typeof window === 'undefined') return null;
  try {
    if (!sharedAudioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function playBidChime(sfxEnabled: boolean, isUser = true): void {
  const ctx = getAudioContext(sfxEnabled);
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isUser ? 660 : 520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(isUser ? 880 : 660, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  } catch {
    // Ignore Web Audio errors
  }
}

export function playGavelStrike(sfxEnabled: boolean): void {
  const ctx = getAudioContext(sfxEnabled);
  if (!ctx) return;
  try {
    [0, 0.14].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, ctx.currentTime + offset);
      osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + offset + 0.11);
      gain.gain.setValueAtTime(0.28, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.13);
    });
  } catch {
    // Ignore Web Audio errors
  }
}

export function playTickSound(sfxEnabled: boolean): void {
  const ctx = getAudioContext(sfxEnabled);
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, ctx.currentTime);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  } catch {
    // Ignore Web Audio errors
  }
}

export function formatSpeechCr(val: number): string {
  if (val < 1) {
    return `${Math.round(val * 100)} lakhs`;
  }
  const cr = Math.floor(val);
  const lakhs = Math.round((val - cr) * 100);
  if (lakhs === 0) return `${cr} crore rupees`;
  return `${cr} crore ${lakhs} lakhs`;
}

export function formatSpeechCrHindi(val: number): string {
  if (val < 1) {
    return `${Math.round(val * 100)} लाख रुपये`;
  }
  const cr = Math.floor(val);
  const lakhs = Math.round((val - cr) * 100);
  if (lakhs === 0) return `${cr} करोड़ रुपये`;
  return `${cr} करोड़ ${lakhs} लाख रुपये`;
}

export const FRANCHISE_HINDI_NAMES: Record<TeamCode, string> = {
  LSG: 'लखनऊ सुपर जायंट्स',
  KKR: 'कोलकाता नाइट राइडर्स',
  SRH: 'सनराइजर्स हैदराबाद',
  DC: 'दिल्ली कैपिटल्स',
  MI: 'मुंबई इंडियंस',
  CSK: 'चेन्नई सुपर किंग्स',
  RR: 'राजस्थान रॉयल्स',
  PBKS: 'पंजाब किंग्स',
  RCB: 'रॉयल चैलेंजर्स बेंगलुरु',
  GT: 'गुजरात टाइटंस',
};

export const ROLE_HINDI: Record<string, string> = {
  Batter: 'बल्लेबाज़',
  'All-Rounder': 'ऑल-राउंडर',
  Wicketkeeper: 'विकेटकीपर',
  Bowler: 'गेंदबाज़',
};

const MAX_CLIENT_AUDIO_CACHE = 120;
const clientAudioCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;
let activeFetchController: AbortController | null = null;
let speechSeq = 0;

function cacheAudioUrl(key: string, objectUrl: string) {
  if (clientAudioCache.size >= MAX_CLIENT_AUDIO_CACHE) {
    const oldestKey = clientAudioCache.keys().next().value;
    if (oldestKey) {
      const oldUrl = clientAudioCache.get(oldestKey);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      clientAudioCache.delete(oldestKey);
    }
  }
  clientAudioCache.set(key, objectUrl);
}

export interface SpeakMallikaOptions {
  lang?: VoiceLanguage;
  tone?: VoiceTone;
  interrupt?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (msg: string) => void;
}

export async function speakMallika(
  text: string,
  voiceEnabled: boolean,
  options: SpeakMallikaOptions = {}
): Promise<void> {
  if (!voiceEnabled || typeof window === 'undefined' || !text.trim()) return;

  const {
    lang = 'en',
    tone = 'general',
    interrupt = true,
    onStart,
    onEnd,
    onError,
  } = options;

  if (interrupt) {
    stopMallikaSpeech();
  }

  const mySeq = ++speechSeq;
  const cacheKey = `${lang}:${tone}:${text}`;

  try {
    let objectUrl = clientAudioCache.get(cacheKey);
    if (!objectUrl) {
      const controller = new AbortController();
      activeFetchController = controller;

      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, lang, tone }),
        signal: controller.signal,
      });

      if (activeFetchController === controller) {
        activeFetchController = null;
      }

      if (!res.ok) {
        let errorMsg = `Voice service error (${res.status})`;
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson?.error) errorMsg = errJson.error;
        } catch {
          // Keep status message
        }
        onError?.(errorMsg);
        onEnd?.();
        return;
      }

      const wavBlob = await res.blob();
      objectUrl = URL.createObjectURL(wavBlob);
      cacheAudioUrl(cacheKey, objectUrl);
    }

    if (mySeq !== speechSeq) {
      onEnd?.();
      return;
    }

    const audio = new Audio(objectUrl);
    activeAudio = audio;
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      onEnd?.();
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      onEnd?.();
    };

    onStart?.();
    await audio.play();
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      onEnd?.();
      return;
    }
    if (err instanceof DOMException && err.name === 'NotAllowedError') {
      // Browser blocked autoplay before direct user gesture
      onEnd?.();
      return;
    }
    const msg = err instanceof Error ? err.message : 'Unable to play auctioneer audio.';
    onError?.(msg);
    onEnd?.();
  }
}

export function stopMallikaSpeech(): void {
  speechSeq += 1;
  if (activeFetchController) {
    activeFetchController.abort();
    activeFetchController = null;
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore
    }
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}
