import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini client (server-side only)
const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: geminiApiKey,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const MODEL_NAME = 'gemini-helium';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10mb' }));

// Minimal security headers compatible with iframe preview
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Simple per-IP in-memory rate limiter for AI endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 30;
  if (rateBuckets.size > 500) {
    for (const [key, entry] of rateBuckets) {
      if (now > entry.resetAt) rateBuckets.delete(key);
    }
  }
  const bucket = rateBuckets.get(ip);

  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return next();
  }
  if (bucket.count >= maxRequests) {
    return res.status(429).json({
      error: 'Too many requests. Please wait a moment before sending another AI request.',
    });
  }
  bucket.count += 1;
  return next();
}

const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

function parseDataUrl(dataUrl?: string): { mime_type: string; data: string } | null {
  if (!dataUrl) return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  const mime_type = match[1].toLowerCase();
  const data = match[2];
  if (!ALLOWED_IMAGE_MIME.includes(mime_type)) {
    throw new Error('Unsupported image format. Please upload a JPEG, PNG, WebP, or GIF image.');
  }
  // Rough decoded byte size check (~6MB max)
  if (data.length * 0.75 > 6 * 1024 * 1024) {
    throw new Error('Image is too large. Please upload an image smaller than 6 MB.');
  }
  return { mime_type, data };
}

function ensureGeminiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error:
        'Gemini AI is not configured on the server yet. Please check Settings > Secrets for GEMINI_API_KEY, or try the built-in sample demonstrations.',
      code: 'MISSING_API_KEY',
    });
    return false;
  }
  return true;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'The configured Gemini API key could not access the service. Please check your key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI rate limit reached. Please wait briefly or review your API quota.',
    };
  }
  if (raw.includes('Unsupported image format') || raw.includes('too large')) {
    return { status: 400, message: raw };
  }
  return {
    status: 500,
    message: raw.length > 260 ? raw.slice(0, 260) + '…' : raw || 'Unable to process AI request.',
  };
}

function safeJsonParse<T>(text: string | undefined, fallback: T): T {
  if (!text) return fallback;
  const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'nuvora-ai',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// 1. Object Intelligence Studio — multimodal image analysis
const analyzeSchema = z.object({
  imageDataUrl: z.string().optional(),
  description: z.string().max(1000).optional(),
  categoryHint: z.string().max(60).optional(),
});

app.post('/api/analyze-object', checkRateLimit, async (req: Request, res: Response) => {
  if (!ensureGeminiKey(res)) return;
  try {
    const parsed = analyzeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input payload.', details: parsed.error.flatten() });
    }
    const { imageDataUrl, description, categoryHint } = parsed.data;
    if (!imageDataUrl && (!description || description.trim().length < 3)) {
      return res.status(400).json({ error: 'Please upload an image or provide a brief object description.' });
    }

    const imagePart = parseDataUrl(imageDataUrl);
    const inputBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    if (imagePart) {
      inputBlocks.push({
        type: 'image',
        mime_type: imagePart.mime_type,
        data: imagePart.data,
      });
    }

    const promptText = [
      'Analyze this unwanted or secondhand object for NUVORA AI, a circular economy second-life discovery platform.',
      categoryHint ? `User category hint: ${categoryHint}.` : '',
      description ? `User notes: ${description}.` : '',
      'Be strictly honest and grounded in what is visible (or described).',
      'DO NOT invent numeric confidence scores, percentages, or claim to detect hidden internal damage.',
      'Return structured JSON matching the requested schema.',
    ]
      .filter(Boolean)
      .join('\n');

    inputBlocks.push({ type: 'text', text: promptText });

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: inputBlocks,
      store: false,
      system_instruction:
        'You are a careful materials analyst and circular-economy specialist. Describe only observable features, likely common materials, practical reuse options, repairability, and visible safety cautions.',
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            objectName: { type: 'string' },
            category: {
              type: 'string',
              enum: [
                'Wood',
                'Plastic',
                'Metal',
                'Glass',
                'Paper',
                'Fabric',
                'Electronics',
                'Furniture',
                'Household objects',
                'Other',
              ],
            },
            summary: { type: 'string' },
            likelyMaterials: {
              type: 'array',
              items: { type: 'string' },
            },
            visibleCondition: {
              type: 'string',
              enum: ['Like new', 'Good', 'Fair / worn', 'Visibly damaged', 'Unclear from photo'],
            },
            conditionNotes: { type: 'string' },
            visibleDamage: {
              type: 'array',
              items: { type: 'string' },
            },
            reusePotential: {
              type: 'string',
              enum: ['High', 'Moderate', 'Low — best recycled'],
            },
            reusePotentialReason: { type: 'string' },
            repairability: {
              type: 'string',
              enum: ['Straightforward DIY', 'Moderate skill', 'Specialist recommended', 'Not practical to repair'],
            },
            repairabilityNotes: { type: 'string' },
            recommendedActions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  action: {
                    type: 'string',
                    enum: ['Upcycle', 'Repair', 'Reuse / Resell', 'Donate', 'Recycle'],
                  },
                  reason: { type: 'string' },
                  priority: { type: 'string', enum: ['Primary', 'Alternative'] },
                },
                required: ['action', 'reason', 'priority'],
              },
            },
            safetyConcerns: {
              type: 'array',
              items: { type: 'string' },
            },
            recyclingGuidance: { type: 'string' },
            estimatedWeightKg: { type: 'number' },
            observationLimitNote: { type: 'string' },
          },
          required: [
            'objectName',
            'category',
            'summary',
            'likelyMaterials',
            'visibleCondition',
            'conditionNotes',
            'visibleDamage',
            'reusePotential',
            'reusePotentialReason',
            'repairability',
            'repairabilityNotes',
            'recommendedActions',
            'safetyConcerns',
            'recyclingGuidance',
            'estimatedWeightKg',
            'observationLimitNote',
          ],
        },
      },
    });

    const data = safeJsonParse<Record<string, unknown>>(interaction.output_text, {});
    if (!data.objectName) {
      return res.status(502).json({
        error: 'AI returned an incomplete analysis response. Please try again.',
      });
    }
    return res.json({ analysis: data, source: 'gemini' });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

// 2. Second-Life Generator — generates 5+ creative transformations
const transformSchema = z.object({
  objectName: z.string().min(2).max(160),
  category: z.string().max(60).optional(),
  likelyMaterials: z.array(z.string().max(80)).max(12).optional(),
  conditionNotes: z.string().max(600).optional(),
  imageDataUrl: z.string().optional(),
});

app.post('/api/generate-transformations', checkRateLimit, async (req: Request, res: Response) => {
  if (!ensureGeminiKey(res)) return;
  try {
    const parsed = transformSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input payload.' });
    }
    const { objectName, category, likelyMaterials, conditionNotes, imageDataUrl } = parsed.data;
    const imagePart = parseDataUrl(imageDataUrl);

    const inputBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];
    if (imagePart) {
      inputBlocks.push({
        type: 'image',
        mime_type: imagePart.mime_type,
        data: imagePart.data,
      });
    }

    inputBlocks.push({
      type: 'text',
      text: [
        `Generate exactly 6 distinct, practical, creative second-life transformation ideas for: ${objectName}.`,
        category ? `Category: ${category}.` : '',
        likelyMaterials?.length ? `Materials: ${likelyMaterials.join(', ')}.` : '',
        conditionNotes ? `Observed condition: ${conditionNotes}.` : '',
        'Include a mix of quick beginner ideas and more ambitious projects. Every idea must include realistic tools, materials, estimated cost (USD string like "$0–$12"), difficulty, completion time, clear step-by-step instructions, safety precautions, environmental benefits, and a diagramType matching one of: planter, lamp, shelf, organizer, bag, furniture, art.',
      ]
        .filter(Boolean)
        .join('\n'),
    });

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: inputBlocks,
      store: false,
      system_instruction:
        'You are an industrial upcycling designer and maker educator. Produce practical, safe, inspiring DIY transformation blueprints with realistic estimates.',
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            ideas: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  title: { type: 'string' },
                  description: { type: 'string' },
                  requiredMaterials: { type: 'array', items: { type: 'string' } },
                  requiredTools: { type: 'array', items: { type: 'string' } },
                  estimatedCost: { type: 'string' },
                  difficulty: { type: 'string', enum: ['Beginner', 'Intermediate', 'Advanced'] },
                  completionTime: { type: 'string' },
                  steps: { type: 'array', items: { type: 'string' } },
                  safetyPrecautions: { type: 'array', items: { type: 'string' } },
                  environmentalBenefit: { type: 'string' },
                  estimatedWasteDivertedKg: { type: 'number' },
                  diagramType: {
                    type: 'string',
                    enum: ['planter', 'lamp', 'shelf', 'organizer', 'bag', 'furniture', 'art'],
                  },
                },
                required: [
                  'id',
                  'title',
                  'description',
                  'requiredMaterials',
                  'requiredTools',
                  'estimatedCost',
                  'difficulty',
                  'completionTime',
                  'steps',
                  'safetyPrecautions',
                  'environmentalBenefit',
                  'estimatedWasteDivertedKg',
                  'diagramType',
                ],
              },
            },
          },
          required: ['ideas'],
        },
      },
    });

    const data = safeJsonParse<{ ideas?: unknown[] }>(interaction.output_text, { ideas: [] });
    return res.json({ ideas: Array.isArray(data.ideas) ? data.ideas : [], source: 'gemini' });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

// 3. Repair Intelligence
const repairSchema = z.object({
  imageDataUrl: z.string().optional(),
  itemName: z.string().max(160).optional(),
  damageDescription: z.string().min(3).max(1200),
  category: z.string().max(60).optional(),
});

app.post('/api/repair-intelligence', checkRateLimit, async (req: Request, res: Response) => {
  if (!ensureGeminiKey(res)) return;
  try {
    const parsed = repairSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please describe the visible damage (at least 3 characters).' });
    }
    const { imageDataUrl, itemName, damageDescription, category } = parsed.data;
    const imagePart = parseDataUrl(imageDataUrl);

    const inputBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];
    if (imagePart) {
      inputBlocks.push({
        type: 'image',
        mime_type: imagePart.mime_type,
        data: imagePart.data,
      });
    }

    inputBlocks.push({
      type: 'text',
      text: [
        'Assess this damaged object and produce a practical repair plan.',
        itemName ? `Item: ${itemName}.` : '',
        category ? `Category: ${category}.` : '',
        `Damage notes: ${damageDescription}.`,
        'NEVER guarantee safety based on an image or text alone. Clearly flag electrical, lithium battery, chemical, pressurized, or structural hazards and advise qualified professional repair when appropriate.',
      ]
        .filter(Boolean)
        .join('\n'),
    });

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: inputBlocks,
      store: false,
      system_instruction:
        'You are a careful repair technician and right-to-repair educator. Provide clear, honest repair vs. replace trade-offs and strong safety warnings for any potentially hazardous component.',
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            itemSummary: { type: 'string' },
            visibleDamageAnalysis: { type: 'string' },
            approaches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  suitability: { type: 'string' },
                  difficulty: { type: 'string', enum: ['Beginner', 'Intermediate', 'Specialist'] },
                  estimatedCost: { type: 'string' },
                  estimatedTime: { type: 'string' },
                  tools: { type: 'array', items: { type: 'string' } },
                  materials: { type: 'array', items: { type: 'string' } },
                  steps: { type: 'array', items: { type: 'string' } },
                },
                required: [
                  'title',
                  'suitability',
                  'difficulty',
                  'estimatedCost',
                  'estimatedTime',
                  'tools',
                  'materials',
                  'steps',
                ],
              },
            },
            repairVsReplace: {
              type: 'object',
              properties: {
                estimatedRepairCost: { type: 'string' },
                estimatedReplacementCost: { type: 'string' },
                verdict: {
                  type: 'string',
                  enum: ['Strongly worth repairing', 'Case-by-case', 'Consider recycling / replacement'],
                },
                reasoning: { type: 'string' },
              },
              required: ['estimatedRepairCost', 'estimatedReplacementCost', 'verdict', 'reasoning'],
            },
            hazardWarnings: {
              type: 'array',
              items: { type: 'string' },
            },
            safetyDisclaimer: { type: 'string' },
          },
          required: [
            'itemSummary',
            'visibleDamageAnalysis',
            'approaches',
            'repairVsReplace',
            'hazardWarnings',
            'safetyDisclaimer',
          ],
        },
      },
    });

    const data = safeJsonParse<Record<string, unknown>>(interaction.output_text, {});
    if (!Array.isArray(data.approaches) || data.approaches.length === 0) {
      return res.status(502).json({
        error: 'AI returned an incomplete repair plan. Please try again.',
      });
    }
    return res.json({ plan: data, source: 'gemini' });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

// 4. Context-Aware Sustainability AI Assistant
const assistantSchema = z.object({
  message: z.string().min(1).max(1600),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2400),
      })
    )
    .max(16)
    .optional(),
  objectContext: z
    .object({
      objectName: z.string().max(160),
      category: z.string().max(60),
      likelyMaterials: z.array(z.string().max(80)).max(10).optional(),
      visibleCondition: z.string().max(80).optional(),
      summary: z.string().max(600).optional(),
    })
    .nullable()
    .optional(),
});

app.post('/api/assistant', checkRateLimit, async (req: Request, res: Response) => {
  if (!ensureGeminiKey(res)) return;
  try {
    const parsed = assistantSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter a valid message.' });
    }
    const { message, history = [], objectContext } = parsed.data;

    const contextSummary = objectContext
      ? `Currently active analyzed object in workspace: "${objectContext.objectName}" (${objectContext.category}). Materials: ${(objectContext.likelyMaterials || []).join(', ') || 'unspecified'}. Condition: ${objectContext.visibleCondition || 'unknown'}. Notes: ${objectContext.summary || 'none'}.`
      : 'No object is currently active in the scanner workspace.';

    const conversationTranscript = history
      .slice(-10)
      .map((m) => `${m.role === 'user' ? 'User' : 'NUVORA Assistant'}: ${m.content}`)
      .join('\n\n');

    const prompt = [
      contextSummary,
      conversationTranscript ? `Conversation so far:\n${conversationTranscript}` : '',
      `User question: ${message}`,
      'Answer practically, concisely, and accurately. Never invent local donation facility addresses or claim hidden safety inspections from photos. Format clearly with short paragraphs and plain bullet points when listing steps.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      store: false,
      system_instruction:
        'You are the NUVORA AI sustainability assistant. Help users reuse, repair, upcycle, donate, or responsibly recycle everyday items. Be warm, direct, practical, and honest about safety limits and environmental estimate assumptions.',
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            suggestedFollowUps: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['reply', 'suggestedFollowUps'],
        },
      },
    });

    const data = safeJsonParse<{ reply?: string; suggestedFollowUps?: string[] }>(
      interaction.output_text,
      { reply: interaction.output_text || 'I could not generate a response.', suggestedFollowUps: [] }
    );
    return res.json({
      reply: typeof data.reply === 'string' && data.reply.trim() ? data.reply : 'I could not generate a response.',
      suggestedFollowUps: Array.isArray(data.suggestedFollowUps) ? data.suggestedFollowUps.slice(0, 3) : [],
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

// JSON 404 for unknown API endpoints
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Express error middleware to return structured JSON for body parser or unexpected errors
app.use((err: { status?: number; type?: string; message?: string }, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    return res.status(413).json({
      error: 'Uploaded image or payload is too large. Please keep images under 6 MB.',
    });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request payload.' });
  }
  return res.status(err?.status || 500).json({
    error: err?.message || 'Unexpected server error.',
  });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NUVORA AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
