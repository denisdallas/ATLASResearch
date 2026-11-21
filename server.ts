import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { GoogleGenAI, Type } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_BASE64_LENGTH = 10 * 1024 * 1024; // ~7.5MB raw image

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'atlas-backend' });
  });

  app.get('/api/ai/status', (_req: Request, res: Response) => {
    const apiKey = getConfiguredApiKey();
    res.json({
      connected: Boolean(apiKey),
      provider: 'Google Gemini API',
      model: MODEL_NAME,
      message: apiKey
        ? 'Gemini API key detected on server.'
        : 'GEMINI_API_KEY is not configured on the server. AI aerial imagery analysis is unavailable until configured.',
    });
  });

  app.post('/api/ai/analyze', async (req: Request, res: Response) => {
    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message:
          'Google Gemini API is not connected. Set GEMINI_API_KEY in server environment secrets to run real aerial imagery analysis.',
      });
      return;
    }

    const body = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
      focusPrompt?: unknown;
    };

    if (typeof body?.mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(body.mimeType)) {
      res.status(400).json({
        error: 'INVALID_MIME_TYPE',
        message: 'Unsupported image format. Please upload a PNG, JPEG, or WebP image.',
      });
      return;
    }

    if (
      typeof body?.imageBase64 !== 'string' ||
      body.imageBase64.length === 0 ||
      body.imageBase64.length > MAX_BASE64_LENGTH
    ) {
      res.status(400).json({
        error: 'INVALID_IMAGE_PAYLOAD',
        message: 'Image payload is missing or exceeds the 7.5 MB upload limit.',
      });
      return;
    }

    // Validate base64 characters cleanly
    if (!/^[A-Za-z0-9+/=]+$/.test(body.imageBase64)) {
      res.status(400).json({
        error: 'MALFORMED_BASE64',
        message: 'Uploaded image data is not valid base64.',
      });
      return;
    }

    const focusPrompt =
      typeof body.focusPrompt === 'string' ? body.focusPrompt.trim().slice(0, 500) : '';

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const instruction = [
        'You are an aerial & spatial remote-sensing research analyst for ATLAS (Autonomous Terrain & Location Analysis System).',
        'Analyze the provided aerial, satellite, or drone photograph objectively and conservatively.',
        'Do not invent coordinates, sensor metadata, or measurements that are not directly observable in the image.',
        'Explicitly state visual limitations, occlusions, resolution constraints, or classification uncertainties.',
      ].join(' ');

      const userPrompt = focusPrompt
        ? `Analyze this aerial image with special attention to: ${focusPrompt}`
        : 'Perform a structured aerial terrain and object analysis of this image.';

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: body.mimeType,
                data: body.imageBase64,
              },
            },
            {
              text: userPrompt,
            },
          ],
        },
        config: {
          systemInstruction: instruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              sceneSummary: {
                type: Type.STRING,
                description:
                  'Concise, factual overview of the visible terrain, land use, and scene composition.',
              },
              detectedObjects: {
                type: Type.ARRAY,
                description:
                  'Distinct structures, vehicles, terrain features, or natural objects observable in the frame.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: {
                      type: Type.STRING,
                      description: 'Object or feature class name.',
                    },
                    locationHint: {
                      type: Type.STRING,
                      description:
                        'Approximate region in frame (e.g., upper-left quadrant, central corridor).',
                    },
                    confidenceNote: {
                      type: Type.STRING,
                      description:
                        'Visual basis and certainty caveat (e.g., High visual clarity, Partial occlusion).',
                    },
                  },
                  required: ['label', 'locationHint', 'confidenceNote'],
                },
              },
              environmentalObservations: {
                type: Type.ARRAY,
                description:
                  'Observations on lighting, shadows, terrain relief, vegetation, water, or atmospheric haze.',
                items: { type: Type.STRING },
              },
              limitationsAndUncertainty: {
                type: Type.ARRAY,
                description:
                  'Explicit caveats regarding image resolution, angle, shadows, missing scale/altitude metadata, or ambiguity.',
                items: { type: Type.STRING },
              },
            },
            required: [
              'sceneSummary',
              'detectedObjects',
              'environmentalObservations',
              'limitationsAndUncertainty',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'EMPTY_MODEL_RESPONSE',
          message: 'Gemini API returned an empty response.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        model: MODEL_NAME,
        analyzedAt: new Date().toISOString(),
        result: parsed,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unexpected error communicating with Gemini API.';
      console.error('[ATLAS AI] Gemini analyze error:', message);
      res.status(502).json({
        error: 'GEMINI_UPSTREAM_ERROR',
        message: `Gemini API analysis failed: ${message}`,
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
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
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[ATLAS] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[ATLAS] Fatal server startup error:', err);
  process.exit(1);
});
