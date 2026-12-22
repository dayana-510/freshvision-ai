import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_LENGTH = 14_000_000; // ~10 MB raw image binary

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const INSPECTION_SCHEMA = {
  type: 'object',
  properties: {
    isProduce: {
      type: 'boolean',
      description: 'True only if the image clearly contains a fruit or vegetable suitable for freshness inspection.',
    },
    rejectionReason: {
      type: 'string',
      description: 'If isProduce is false, brief factual explanation of what is shown instead of produce.',
    },
    produceType: {
      type: 'string',
      description: 'Identified fruit or vegetable name (preferring one of: Apple, Banana, Orange, Tomato, Potato, Bell Pepper, Cucumber, Carrot, Strawberry, Grape).',
    },
    predictedClass: {
      type: 'string',
      description: 'Formatted class label such as "Fresh Apple" or "Rotten Tomato".',
    },
    freshness: {
      type: 'string',
      enum: ['Fresh', 'Rotten'],
      description: 'Binary freshness classification.',
    },
    confidence: {
      type: 'number',
      description: 'Model confidence percentage for predictedClass between 0 and 100.',
    },
    qualityGrade: {
      type: 'string',
      enum: ['Grade A', 'Grade B', 'Reject'],
      description: 'Commercial quality grade derived from surface integrity and freshness.',
    },
    shelfLifeEstimate: {
      type: 'string',
      description: 'Estimated remaining shelf life, e.g. "6–8 days refrigerated" or "0 days — discard immediately".',
    },
    storageRecommendation: {
      type: 'string',
      description: 'Actionable post-inspection handling or storage recommendation (1–2 concise sentences).',
    },
    explanation: {
      type: 'string',
      description: 'Concise plain-language visual explanation describing which surface features drove the classification.',
    },
    visualDefects: {
      type: 'array',
      description: 'Key visual observations across peel/skin integrity, discoloration, bruising, mold, and moisture.',
      items: {
        type: 'object',
        properties: {
          category: { type: 'string' },
          severity: { type: 'string', enum: ['None', 'Low', 'Moderate', 'High'] },
          observation: { type: 'string' },
        },
        required: ['category', 'severity', 'observation'],
      },
    },
    classProbabilities: {
      type: 'array',
      description: 'Top 5 candidate produce-freshness classes ordered highest to lowest, probabilities summing to ~100.',
      items: {
        type: 'object',
        properties: {
          className: { type: 'string' },
          probability: { type: 'number' },
        },
        required: ['className', 'probability'],
      },
    },
    gradCamRegions: {
      type: 'array',
      description: '2 to 5 normalized spatial attention regions highlighting the exact areas on the image that influenced the prediction (especially lesions, mold, stem rot, bruising, or clean skin texture). Coordinates must be in [0, 1].',
      items: {
        type: 'object',
        properties: {
          x: { type: 'number', description: 'Horizontal center in [0.05, 0.95] relative to full image width.' },
          y: { type: 'number', description: 'Vertical center in [0.05, 0.95] relative to full image height.' },
          rx: { type: 'number', description: 'Horizontal Gaussian radius in [0.06, 0.34].' },
          ry: { type: 'number', description: 'Vertical Gaussian radius in [0.06, 0.34].' },
          weight: { type: 'number', description: 'Relative activation weight in [0.25, 1.0].' },
          label: { type: 'string', description: 'Short label for what this attention hotspot shows (e.g. "Fungal patch", "Sunken rot lesion", "Healthy peel sheen").' },
        },
        required: ['x', 'y', 'rx', 'ry', 'weight', 'label'],
      },
    },
  },
  required: [
    'isProduce',
    'produceType',
    'predictedClass',
    'freshness',
    'confidence',
    'qualityGrade',
    'shelfLifeEstimate',
    'storageRecommendation',
    'explanation',
    'visualDefects',
    'classProbabilities',
    'gradCamRegions',
  ],
};

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('401')) {
    return {
      status: 403,
      message: 'API key validation failed. Please verify the key configured in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'API quota exceeded. Please wait a moment and retry, or check your billing tier in Settings > Secrets.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: 'The configured vision model endpoint could not be reached. Please try again shortly.',
    };
  }
  return {
    status: 502,
    message: raw || 'Vision inspection service returned an unexpected error.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'FreshVision AI Inspection Server',
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/inspect', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType, fileName } = req.body ?? {};

      if (typeof imageBase64 !== 'string' || imageBase64.trim().length < 64) {
        res.status(400).json({ error: 'Invalid or empty image payload. Please upload a valid produce photograph.' });
        return;
      }

      if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          error: `Unsupported image format "${String(mimeType || 'unknown')}". Allowed formats: JPEG, PNG, and WebP.`,
        });
        return;
      }

      // Strip optional data URI prefix if passed
      const cleanedBase64 = imageBase64.includes(',') ? imageBase64.split(',').pop()!.trim() : imageBase64.trim();

      if (cleanedBase64.length > MAX_BASE64_LENGTH) {
        res.status(400).json({ error: 'Image exceeds the 10 MB inspection limit. Please upload a smaller image.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Please set it in Settings > Secrets.',
        });
        return;
      }

      const startMs = Date.now();

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are FreshVision AI, a calibrated agricultural food quality computer vision inspector trained on a 20-class produce freshness dataset (Fresh/Rotten for Apple, Banana, Orange, Tomato, Potato, Bell Pepper, Cucumber, Carrot, Strawberry, Grape). Inspect the image objectively and precisely. First determine whether the image actually shows a fruit or vegetable; if it does not (e.g., blank graphic, document, electronics, abstract test pattern, person, landscape), set isProduce to false and explain briefly in rejectionReason. When produce is present, carefully locate visible surface defects (rot lesions, fungal mold patches, bruising, stem decay, splitting, wrinkling) or healthy intact regions, and provide accurate normalized (x, y) Grad-CAM spatial attention coordinates matching the exact visual position of those features in the image frame. Never invent defects on clean fresh produce.',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: cleanedBase64,
          },
          {
            type: 'text',
            text: `Inspect this submitted image${fileName ? ` (filename: ${String(fileName).slice(0, 80)})` : ''}. Classify produce type, Fresh vs Rotten condition, confidence score, quality grade, shelf life, visual defect observations, top 5 class probabilities across the 20-class produce taxonomy, and normalized Grad-CAM attention regions pointing accurately to the decisive visual areas on the image.`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: INSPECTION_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Vision model returned an empty inspection response.' });
        return;
      }

      let parsed: any;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({ error: 'Vision model returned malformed JSON output.' });
        return;
      }

      const inferenceTimeMs = Date.now() - startMs;

      const safeRegions = Array.isArray(parsed.gradCamRegions)
        ? parsed.gradCamRegions.slice(0, 6).map((r: any) => ({
            x: clamp(Number(r.x), 0.05, 0.95),
            y: clamp(Number(r.y), 0.05, 0.95),
            rx: clamp(Number(r.rx), 0.06, 0.34),
            ry: clamp(Number(r.ry), 0.06, 0.34),
            weight: clamp(Number(r.weight), 0.2, 1.0),
            label: String(r.label || 'Attention region').slice(0, 64),
          }))
        : [];

      const safeProbs = Array.isArray(parsed.classProbabilities)
        ? parsed.classProbabilities.slice(0, 5).map((p: any) => ({
            className: String(p.className || 'Unknown').slice(0, 48),
            probability: clamp(Math.round(Number(p.probability) * 10) / 10, 0, 100),
          }))
        : [];

      const safeDefects = Array.isArray(parsed.visualDefects)
        ? parsed.visualDefects.slice(0, 6).map((d: any) => ({
            category: String(d.category || 'Surface').slice(0, 40),
            severity: ['None', 'Low', 'Moderate', 'High'].includes(d.severity) ? d.severity : 'Low',
            observation: String(d.observation || '').slice(0, 220),
          }))
        : [];

      const freshness = parsed.freshness === 'Rotten' ? 'Rotten' : 'Fresh';
      const grade = ['Grade A', 'Grade B', 'Reject'].includes(parsed.qualityGrade)
        ? parsed.qualityGrade
        : freshness === 'Rotten'
          ? 'Reject'
          : 'Grade A';

      res.json({
        isProduce: Boolean(parsed.isProduce),
        rejectionReason: parsed.rejectionReason ? String(parsed.rejectionReason).slice(0, 240) : undefined,
        produceType: String(parsed.produceType || 'Unknown').slice(0, 48),
        predictedClass: String(parsed.predictedClass || `${freshness} ${parsed.produceType || 'Produce'}`).slice(0, 64),
        freshness,
        confidence: clamp(Math.round(Number(parsed.confidence) * 10) / 10, 0, 100),
        qualityGrade: grade,
        shelfLifeEstimate: String(parsed.shelfLifeEstimate || (freshness === 'Rotten' ? '0 days — discard' : '5–7 days chilled')).slice(0, 80),
        storageRecommendation: String(parsed.storageRecommendation || 'Store in clean temperature-controlled environment.').slice(0, 300),
        explanation: String(parsed.explanation || '').slice(0, 450),
        visualDefects: safeDefects,
        classProbabilities: safeProbs,
        gradCamRegions: safeRegions,
        inferenceTimeMs,
      });
    } catch (err) {
      console.error('[/api/inspect] error:', err);
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (!IS_PROD) {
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
    console.log(`FreshVision AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FreshVision AI server:', err);
  process.exit(1);
});
