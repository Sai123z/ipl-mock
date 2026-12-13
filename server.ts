import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

type VoiceLanguage = 'en' | 'hi' | 'bilingual';
type VoiceTone = 'opening' | 'bid' | 'warning' | 'sold' | 'unsold' | 'general';

const VALID_LANGS = new Set<VoiceLanguage>(['en', 'hi', 'bilingual']);
const VALID_TONES = new Set<VoiceTone>(['opening', 'bid', 'warning', 'sold', 'unsold', 'general']);

const PORT = Number(process.env.PORT) || 3000;
const MAX_CACHE_ENTRIES = 200;

function createTtsClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

let cachedTtsClient: GoogleGenAI | null = createTtsClient();

function getTtsClient(): GoogleGenAI | null {
  if (!cachedTtsClient) {
    cachedTtsClient = createTtsClient();
  }
  return cachedTtsClient;
}

const audioCache = new Map<string, Buffer>();

function getStylePrompt(lang: VoiceLanguage, tone: VoiceTone): string {
  if (lang === 'hi') {
    switch (tone) {
      case 'opening':
        return 'Authoritative, poised Indian female IPL cricket auctioneer speaking clear broadcast Hindi with warm energy as she opens a marquee player lot.';
      case 'bid':
        return 'Crisp, energetic Indian female IPL cricket auctioneer calling a live bid increment in fluent Hindi with steady stadium rhythm.';
      case 'warning':
        return 'Dramatic, measured Indian female IPL cricket auctioneer calling final going-once going-twice warnings in Hindi.';
      case 'sold':
        return 'Triumphant, decisive Indian female IPL cricket auctioneer declaring Hammer Sold in clear broadcast Hindi.';
      case 'unsold':
        return 'Calm, dignified Indian female IPL cricket auctioneer declaring a player unsold in clear Hindi.';
      default:
        return 'Authoritative, articulate Indian female IPL cricket auctioneer speaking clear broadcast Hindi.';
    }
  }

  if (lang === 'bilingual') {
    switch (tone) {
      case 'opening':
        return 'Authoritative Indian female IPL cricket auctioneer naturally blending crisp Indian English and Hindi broadcast phrasing as she introduces a marquee player.';
      case 'bid':
        return 'Energetic Indian female IPL cricket auctioneer seamlessly calling live bids in Indian English with natural Hindi emphasis.';
      case 'warning':
        return 'Dramatic Indian female IPL cricket auctioneer calling final gavel warnings in Indian English and Hindi.';
      case 'sold':
        return 'Triumphant, decisive Indian female IPL cricket auctioneer calling Sold in Indian English and Hindi.';
      case 'unsold':
        return 'Calm, poised Indian female IPL cricket auctioneer declaring unsold in Indian English and Hindi.';
      default:
        return 'Authoritative, warm Indian female IPL cricket auctioneer blending Indian English and Hindi broadcast commentary.';
    }
  }

  switch (tone) {
    case 'opening':
      return 'Authoritative, poised Indian female IPL cricket auctioneer speaking crisp Indian English with welcoming broadcast gravitas.';
    case 'bid':
      return 'Crisp, energetic Indian female IPL cricket auctioneer calling live bid increments in Indian English with brisk stadium cadence.';
    case 'warning':
      return 'Dramatic, suspenseful Indian female IPL cricket auctioneer calling going once, going twice in Indian English.';
    case 'sold':
      return 'Triumphant, decisive Indian female IPL cricket auctioneer calling Fair Warning, Sold in Indian English.';
    case 'unsold':
      return 'Calm, professional Indian female IPL cricket auctioneer declaring a player unsold in Indian English.';
    default:
      return 'Authoritative, articulate Indian female IPL cricket auctioneer speaking clear Indian English broadcast commentary.';
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/tts', async (req: Request, res: Response) => {
    const rawBody = req.body as { text?: unknown; lang?: unknown; tone?: unknown } | undefined;
    const rawText = typeof rawBody?.text === 'string' ? rawBody.text.replace(/[\r\n\t]+/g, ' ').trim() : '';
    const lang: VoiceLanguage =
      typeof rawBody?.lang === 'string' && VALID_LANGS.has(rawBody.lang as VoiceLanguage)
        ? (rawBody.lang as VoiceLanguage)
        : 'en';
    const tone: VoiceTone =
      typeof rawBody?.tone === 'string' && VALID_TONES.has(rawBody.tone as VoiceTone)
        ? (rawBody.tone as VoiceTone)
        : 'general';

    if (!rawText || rawText.length > 500) {
      res.status(400).json({ error: 'Text must be between 1 and 500 characters.' });
      return;
    }

    const cacheKey = `${lang}:${tone}:${rawText}`;
    const hit = audioCache.get(cacheKey);
    if (hit) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('X-TTS-Cache', 'HIT');
      res.send(hit);
      return;
    }

    const client = getTtsClient();
    if (!client) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const style = getStylePrompt(lang, tone);
      const response = await client.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: rawText,
                speechMetadata: {
                  style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'No audio stream was returned by the voice service.' });
        return;
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      if (audioCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = audioCache.keys().next().value;
        if (oldestKey) audioCache.delete(oldestKey);
      }
      audioCache.set(cacheKey, wavBuffer);

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('X-TTS-Cache', 'MISS');
      res.send(wavBuffer);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to generate voice audio.';
      const statusCode =
        msg.includes('403') || msg.includes('PERMISSION_DENIED')
          ? 403
          : msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
            ? 429
            : msg.includes('400') || msg.includes('API_KEY_INVALID')
              ? 400
              : 502;
      res.status(statusCode).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TATA IPL 2027 Auction server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
