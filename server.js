import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

// ROTA DA API: Interação segura com o modelo Gemini no backend
app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'O campo "message" é obrigatório.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(500).json({
        error: 'A variável de ambiente GEMINI_API_KEY não está configurada no servidor.',
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: message,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    return res.json({ text: response.text });
  } catch (error) {
    console.error('Erro ao processar chamada ao Gemini:', error);
    return res.status(500).json({
      error: 'Ocorreu um erro ao processar sua solicitação.',
      details: error instanceof Error ? error.message : String(error),
    });
  }
});

app.post('/api/market-prices', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(500).json({
        error: 'Chave GEMINI_API_KEY não configurada no painel Settings > Secrets para busca em tempo real na web.',
      });
    }

    const todayStr = new Date().toISOString().split('T')[0];

    const prompt = `Pesquise na web as cotações mais recentes (data de referência próxima a ${todayStr}) do mercado pecuário brasileiro:
1. Boi Gordo (R$/arroba @, preço físico à vista bruto) segundo o Indicador CEPEA/ESALQ (SP) e praças físicas da Scot Consultoria / Notícias Agrícolas para os 13 estados: SP, MS, MT, GO, MG, RS, PR, SC, PA, RO, TO, BA, MA.
   Observação importante para RS: se a cotação estiver em R$/kg vivo, converta para R$/@ equivalente considerando rendimento padrão de 50% (preço_kg_vivo * 30).
2. Boi Magro (macho Nelore de reposição ~375kg / 12,5@, valor em R$/cabeça) segundo Scot Consultoria / Notícias Agrícolas / leilões para os mesmos 13 estados (SP, MS, MT, GO, MG, RS, PR, SC, PA, RO, TO, BA, MA).
3. Preços médios físicos recentes de insumos para ração no Brasil (convertidos para R$/kg):
   - Milho grão / moído (base Indicador ESALQ/BM&FBovespa Campinas dividido por 60kg e diferenciais regionais em R$/kg)
   - Farelo de soja (base R$/tonelada dividido por 1000 para R$/kg)
   - Caroço de algodão (base R$/tonelada dividido por 1000 para R$/kg)

Responda EXCLUSIVAMENTE com um JSON válido seguindo exatamente este formato:
{
  "referenceDate": "YYYY-MM-DD",
  "summary": "Breve resumo de 1 frase do momento do mercado (CEPEA/Scot)",
  "ingredientsBase": {
    "milhoKg": 1.15,
    "fareloSojaKg": 1.98,
    "carocoAlgodaoKg": 0.90
  },
  "states": [
    {
      "state": "SP",
      "boiGordo": 398.20,
      "boiMagro": 5698.46,
      "milhoKg": 1.15,
      "fareloSojaKg": 2.02,
      "trend": "up"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const rawText = (response.text ?? '').trim();
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return res.status(502).json({ error: 'Formato inválido retornado na consulta de cotações.' });
    }

    const parsed = JSON.parse(jsonMatch[0]);
    if (!Array.isArray(parsed.states) || parsed.states.length === 0) {
      return res.status(502).json({ error: 'Nenhuma cotação estadual retornada pela pesquisa.' });
    }

    const groundingChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const sources = groundingChunks
      .filter((c) => c?.web?.uri)
      .map((c) => ({
        title: c.web.title || c.web.uri,
        uri: c.web.uri,
      }))
      .slice(0, 6);

    return res.json({
      referenceDate: parsed.referenceDate || todayStr,
      summary: parsed.summary || '',
      ingredientsBase: parsed.ingredientsBase || {},
      states: parsed.states,
      sources,
      updatedAt: new Date().toISOString(),
      isLive: true,
    });
  } catch (error) {
    console.error('Erro ao buscar cotações reais:', error);
    return res.status(502).json({
      error: 'Não foi possível consultar as cotações em tempo real no momento.',
      details: error instanceof Error ? error.message : String(error),
    });
  }
});

// Servir arquivos estáticos do diretório 'dist'
app.use(express.static(path.join(__dirname, 'dist')));

// Tratar todas as outras requisições enviando o index.html (SPA routing)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
