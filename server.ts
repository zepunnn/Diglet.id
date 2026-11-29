import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

interface CategoryMetric {
  category: string;
  amount: number;
  percent: number;
}

interface SummaryRequestBody {
  username?: string;
  periodLabel?: string;
  totalIncome?: number;
  totalExpense?: number;
  balance?: number;
  topIncomeCategories?: CategoryMetric[];
  topExpenseCategories?: CategoryMetric[];
  ffMethodName?: string;
  ffBreakdown?: Array<{ label: string; targetPct: number; targetAmount: number; actualAmount: number }>;
  recentNotes?: Array<{ type: string; category: string; note: string; amount: number; date: string }>;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/ai/summary', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as SummaryRequestBody;
      const totalIncome = Number(body.totalIncome || 0);
      const totalExpense = Number(body.totalExpense || 0);
      const balance = Number(body.balance ?? totalIncome - totalExpense);
      const periodLabel = String(body.periodLabel || 'Periode Aktif').slice(0, 60);
      const username = String(body.username || 'Trainer').slice(0, 40);
      const ffMethodName = String(body.ffMethodName || '70 / 10 / 10 / 10').slice(0, 80);

      if (totalIncome === 0 && totalExpense === 0) {
        res.status(400).json({
          error: 'Belum ada transaksi pada periode ini untuk dirangkum oleh AI.',
        });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `
Kamu adalah Diglet Advisor — asisten keuangan pribadi yang santai, ramah, suportif, dan cerdas di aplikasi diglet.id (digital wallet bernuansa langit cerah & sentuhan Pokemon yang ringan).
Berikan rangkuman keuangan dalam Bahasa Indonesia yang natural, chill, jelas, dan langsung bisa dipraktikkan berdasarkan data berikut:

User: ${username}
Periode: ${periodLabel}
Total Pemasukan: Rp ${totalIncome.toLocaleString('id-ID')}
Total Pengeluaran: Rp ${totalExpense.toLocaleString('id-ID')}
Selisih / Sisa Saldo Periode: Rp ${balance.toLocaleString('id-ID')}

Sumber Pemasukan Terbesar:
${JSON.stringify(body.topIncomeCategories || [], null, 2)}

Pos Pengeluaran Terbesar:
${JSON.stringify(body.topExpenseCategories || [], null, 2)}

Metode Financial Freedom Dipilih: ${ffMethodName}
Perbandingan Target vs Realisasi Financial Freedom:
${JSON.stringify(body.ffBreakdown || [], null, 2)}

Contoh Catatan Manual Terakhir (detail pengeluaran/pemasukan):
${JSON.stringify((body.recentNotes || []).slice(0, 15), null, 2)}

Aturan Output:
- Gunakan nada santai, positif, tidak menghakimi, dengan sentuhan metafora ringan yang relevan jika pas (tanpa berlebihan).
- Sebutkan angka Rupiah dan persentase spesifik dari data user agar terasa akurat dan personal.
- Jangan mengarang angka yang tidak ada di data.
`;

      const config = {
        systemInstruction:
          'Kamu adalah Diglet Advisor, analis keuangan pribadi berbahasa Indonesia yang santai, hangat, ringkas, dan akurat pada angka.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: {
              type: Type.STRING,
              description: 'Judul singkat 1 kalimat (maks 120 karakter) yang merangkum kondisi arus kas periode ini.',
            },
            summaryText: {
              type: Type.STRING,
              description: 'Ringkasan naratif 2-3 kalimat mengenai arus kas masuk, keluar, dan kesehatan dompet.',
            },
            topInsight: {
              type: Type.STRING,
              description: 'Analisa tajam mengenai sumber pemasukan terbesar dan pos pengeluaran paling dominan beserta detail catatan user.',
            },
            ffAdvice: {
              type: Type.STRING,
              description: 'Evaluasi khusus kesesuaian pengeluaran dengan metode Financial Freedom yang dipilih user dan langkah penyesuaiannya.',
            },
            savingTip: {
              type: Type.STRING,
              description: '1 tips praktis yang santai dan realistis untuk periode berikutnya.',
            },
            futureRoadmap: {
              type: Type.STRING,
              description: 'Rencana strategis 3-4 poin konkret (pisahkan dengan baris baru) untuk mencapai Financial Freedom secara bertahap dan saran perbaikan bulan depan berdasarkan angka aktual user.',
            },
          },
          required: ['headline', 'summaryText', 'topInsight', 'ffAdvice', 'savingTip', 'futureRoadmap'],
        },
      };

      const modelsToTry = ['gemini-4-hydrogen', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
      let response;
      let lastError: unknown;

      for (let i = 0; i < modelsToTry.length; i++) {
        try {
          response = await ai.models.generateContent({
            model: modelsToTry[i],
            contents: prompt,
            config,
          });
          break;
        } catch (err) {
          lastError = err;
          const msg = err instanceof Error ? err.message : String(err);
          const isTransient =
            msg.includes('503') ||
            msg.includes('UNAVAILABLE') ||
            msg.includes('429') ||
            msg.toLowerCase().includes('high demand') ||
            msg.toLowerCase().includes('overloaded');
          if (!isTransient || i === modelsToTry.length - 1) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, 650));
        }
      }

      const rawText = (response?.text || '').trim();
      if (!rawText) {
        if (lastError) throw lastError;
        res.status(502).json({ error: 'Respon AI kosong, silakan coba lagi.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : 'Gagal menghasilkan rangkuman AI.';
      console.error('Error in /api/ai/summary:', rawMessage);

      let friendlyMessage = rawMessage;
      let status = 502;

      if (rawMessage.includes('GEMINI_API_KEY')) {
        status = 500;
        friendlyMessage = 'GEMINI_API_KEY belum terkonfigurasi di server.';
      } else if (
        rawMessage.includes('503') ||
        rawMessage.includes('UNAVAILABLE') ||
        rawMessage.toLowerCase().includes('high demand')
      ) {
        status = 503;
        friendlyMessage =
          'Server AI sedang mengalami lonjakan trafik sementara (503). Tunggu beberapa detik lalu klik coba lagi.';
      } else if (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        status = 429;
        friendlyMessage =
          'Batas permintaan AI sementara tercapai (429). Silakan tunggu sebentar lalu coba lagi.';
      }

      res.status(status).json({ error: friendlyMessage });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`diglet.id server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
