import { MarketPrice } from "../types";

export interface MarketGroundSource {
  title: string;
  uri: string;
}

export interface MarketFetchResult {
  prices: MarketPrice[];
  sources: MarketGroundSource[];
  summary?: string;
  referenceDate: string;
  updatedAt: string;
  isLive: boolean;
}

export const SCOT_BOI_MAGRO_REF_KG = 375; // Padrão Scot Consultoria: Macho Nelore Reposição 375 kg (12,5 @)

export function scaleBoiMagroToWeight(boiMagro375Kg: number, targetWeightKg: number): number {
  const safeWeight = targetWeightKg > 0 ? targetWeightKg : SCOT_BOI_MAGRO_REF_KG;
  return parseFloat(((boiMagro375Kg / SCOT_BOI_MAGRO_REF_KG) * safeWeight).toFixed(2));
}

// Base regional de insumos físicos (R$/kg na matéria natural - ref. Nov/2026)
export const REGIONAL_INGREDIENT_DEFAULTS: Record<string, { milhoKg: number; fareloSojaKg: number; carocoAlgodaoKg: number }> = {
  SP: { milhoKg: 1.15, fareloSojaKg: 2.02, carocoAlgodaoKg: 1.05 },
  MS: { milhoKg: 1.02, fareloSojaKg: 1.95, carocoAlgodaoKg: 0.85 },
  MT: { milhoKg: 0.88, fareloSojaKg: 1.93, carocoAlgodaoKg: 0.72 },
  GO: { milhoKg: 1.04, fareloSojaKg: 1.98, carocoAlgodaoKg: 0.88 },
  MG: { milhoKg: 1.12, fareloSojaKg: 2.04, carocoAlgodaoKg: 1.02 },
  RS: { milhoKg: 1.20, fareloSojaKg: 2.12, carocoAlgodaoKg: 1.18 },
  PR: { milhoKg: 1.10, fareloSojaKg: 2.00, carocoAlgodaoKg: 1.08 },
  SC: { milhoKg: 1.18, fareloSojaKg: 2.10, carocoAlgodaoKg: 1.16 },
  PA: { milhoKg: 1.24, fareloSojaKg: 2.25, carocoAlgodaoKg: 1.05 },
  RO: { milhoKg: 1.16, fareloSojaKg: 2.18, carocoAlgodaoKg: 0.96 },
  TO: { milhoKg: 1.12, fareloSojaKg: 2.10, carocoAlgodaoKg: 0.94 },
  BA: { milhoKg: 1.18, fareloSojaKg: 2.15, carocoAlgodaoKg: 0.97 },
  MA: { milhoKg: 1.22, fareloSojaKg: 2.20, carocoAlgodaoKg: 1.00 },
};

const DEFAULT_OTHER_INGREDIENT_PRICES: Record<string, number> = {
  "Silagem de Milho": 0.38,
  "Silagem de Capim": 0.25,
  "Silagem de Sorgo": 0.30,
  "Ureia": 3.25,
  "Ureia Pecuária": 3.25,
  "Núcleo Mineral": 4.60,
  "Núcleo Confinamento": 4.60,
  "Polpa Cítrica": 0.98,
  "Casca de Soja": 1.05,
  "Feno de Tifton": 0.58,
  "Feno de Capim": 0.58,
  "Farelo de Trigo": 1.00,
  "Sorgo Grão": 1.00,
  "Farelo de Algodão 38": 2.00,
  "DDG (Grão de Destilaria)": 1.50,
  "Farelo de Milho (Refaz)": 1.10,
  "Pó de Varredura": 0.72,
  "Melaço de Cana": 1.42,
  "Sal Mineralizado": 2.90,
  "Calcário Calcítico": 0.45,
  "Fosfato Bicálcico": 3.85,
  "Cana-de-açúcar": 0.15,
  "Farelo de Amendoim": 2.20,
  "Casca de Algodão": 0.80,
};

function buildStateIngredientPrices(
  stateCode: string,
  ingredientNames: string[],
  overrides?: { milhoKg?: number; fareloSojaKg?: number; carocoAlgodaoKg?: number }
): Record<string, number> {
  const reg = REGIONAL_INGREDIENT_DEFAULTS[stateCode] || {
    milhoKg: 1.15,
    fareloSojaKg: 2.02,
    carocoAlgodaoKg: 0.95,
  };
  const milho = overrides?.milhoKg && overrides.milhoKg > 0 ? overrides.milhoKg : reg.milhoKg;
  const soja = overrides?.fareloSojaKg && overrides.fareloSojaKg > 0 ? overrides.fareloSojaKg : reg.fareloSojaKg;
  const caroco = overrides?.carocoAlgodaoKg && overrides.carocoAlgodaoKg > 0 ? overrides.carocoAlgodaoKg : reg.carocoAlgodaoKg;

  const prices: Record<string, number> = {
    "Milho Moído": parseFloat(milho.toFixed(2)),
    "Milho Grão": parseFloat(Math.max(0.4, milho - 0.03).toFixed(2)),
    "Farelo de Soja": parseFloat(soja.toFixed(2)),
    "Caroço de Algodão": parseFloat(caroco.toFixed(2)),
  };

  ingredientNames.forEach((name) => {
    if (prices[name] !== undefined) return;
    if (DEFAULT_OTHER_INGREDIENT_PRICES[name] !== undefined) {
      prices[name] = DEFAULT_OTHER_INGREDIENT_PRICES[name];
    }
  });

  return prices;
}

// Cotações calibradas com fechamento CEPEA/ESALQ e Scot Consultoria (Novembro/2026)
export function getCalibratedBaselineMarketPrices(ingredientNames: string[] = []): MarketPrice[] {
  const refDate = new Date().toISOString().split("T")[0];

  const calibratedStates: Array<{ state: string; boiGordo: number; boiMagro: number; trend: "up" | "down" | "stable" }> = [
    { state: "SP", boiGordo: 398.20, boiMagro: 5698.46, trend: "up" },
    { state: "MS", boiGordo: 389.00, boiMagro: 5831.79, trend: "up" },
    { state: "MT", boiGordo: 385.00, boiMagro: 5565.58, trend: "stable" },
    { state: "GO", boiGordo: 386.50, boiMagro: 5506.63, trend: "up" },
    { state: "MG", boiGordo: 390.00, boiMagro: 5289.78, trend: "up" },
    { state: "RS", boiGordo: 388.50, boiMagro: 5393.54, trend: "stable" },
    { state: "PR", boiGordo: 402.00, boiMagro: 5648.67, trend: "up" },
    { state: "SC", boiGordo: 394.27, boiMagro: 5687.50, trend: "stable" },
    { state: "PA", boiGordo: 384.50, boiMagro: 5126.89, trend: "up" },
    { state: "RO", boiGordo: 373.00, boiMagro: 4805.63, trend: "stable" },
    { state: "TO", boiGordo: 383.00, boiMagro: 5344.58, trend: "up" },
    { state: "BA", boiGordo: 386.00, boiMagro: 5249.67, trend: "stable" },
    { state: "MA", boiGordo: 384.00, boiMagro: 5097.72, trend: "up" },
  ];

  return calibratedStates.map((item) => ({
    state: item.state,
    boiGordo: item.boiGordo,
    boiMagro: item.boiMagro,
    ingredientPrices: buildStateIngredientPrices(item.state, ingredientNames),
    date: refDate,
    trend: item.trend,
  }));
}

// Busca cotações REAIS atualizadas via backend (/api/market-prices com Google Search Grounding)
export async function fetchMarketPrices(ingredientNames: string[] = []): Promise<MarketFetchResult> {
  const response = await fetch("/api/market-prices", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ingredientNames }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      payload?.error || `Erro ao consultar cotações em tempo real (HTTP ${response.status}).`
    );
  }

  const refDate: string = payload.referenceDate || new Date().toISOString().split("T")[0];
  const baseIng = payload.ingredientsBase || {};
  const baseline = getCalibratedBaselineMarketPrices(ingredientNames);
  const returnedMap = new Map<string, any>();

  if (Array.isArray(payload.states)) {
    payload.states.forEach((s: any) => {
      if (s?.state) {
        returnedMap.set(String(s.state).toUpperCase().trim(), s);
      }
    });
  }

  const mergedPrices: MarketPrice[] = baseline.map((baseItem) => {
    const live = returnedMap.get(baseItem.state.toUpperCase());
    if (!live) return baseItem;

    const liveGordo = Number(live.boiGordo);
    const liveMagro = Number(live.boiMagro);
    const validGordo = Number.isFinite(liveGordo) && liveGordo > 150 ? parseFloat(liveGordo.toFixed(2)) : baseItem.boiGordo;
    const validMagro = Number.isFinite(liveMagro) && liveMagro > 1500 ? parseFloat(liveMagro.toFixed(2)) : baseItem.boiMagro;

    const trend: "up" | "down" | "stable" =
      live.trend === "up" || live.trend === "down" || live.trend === "stable"
        ? live.trend
        : baseItem.trend;

    return {
      state: baseItem.state,
      boiGordo: validGordo,
      boiMagro: validMagro,
      ingredientPrices: buildStateIngredientPrices(baseItem.state, ingredientNames, {
        milhoKg: Number(live.milhoKg) || Number(baseIng.milhoKg),
        fareloSojaKg: Number(live.fareloSojaKg) || Number(baseIng.fareloSojaKg),
        carocoAlgodaoKg: Number(live.carocoAlgodaoKg) || Number(baseIng.carocoAlgodaoKg),
      }),
      date: refDate,
      trend,
    };
  });

  return {
    prices: mergedPrices,
    sources: Array.isArray(payload.sources) ? payload.sources : [],
    summary: payload.summary || "",
    referenceDate: refDate,
    updatedAt: payload.updatedAt || new Date().toISOString(),
    isLive: true,
  };
}

// Simula choques estocásticos de volatilidade sobre as cotações atuais (sem resetar para valores antigos)
export function simulateMarketVolatility(
  currentPrices: MarketPrice[],
  ingredientNames: string[] = []
): MarketPrice[] {
  const today = new Date().toISOString().split("T")[0];
  const baseList = currentPrices.length > 0 ? currentPrices : getCalibratedBaselineMarketPrices(ingredientNames);

  return baseList.map((item) => {
    const gordoFluct = Math.random() * 0.05 - 0.025; // -2.5% a +2.5%
    const magroFluct = Math.random() * 0.05 - 0.025;
    const newGordo = parseFloat((item.boiGordo * (1 + gordoFluct)).toFixed(2));
    const newMagro = parseFloat((item.boiMagro * (1 + magroFluct)).toFixed(2));

    let trend: "up" | "down" | "stable" = "stable";
    if (gordoFluct > 0.006) trend = "up";
    else if (gordoFluct < -0.006) trend = "down";

    const updatedIngs: Record<string, number> = {};
    const existingIngs =
      item.ingredientPrices && Object.keys(item.ingredientPrices).length > 0
        ? item.ingredientPrices
        : buildStateIngredientPrices(item.state, ingredientNames);

    Object.entries(existingIngs).forEach(([k, val]) => {
      const ingFluct = 1 + (Math.random() * 0.06 - 0.03);
      updatedIngs[k] = parseFloat((val * ingFluct).toFixed(2));
    });

    return {
      state: item.state,
      boiGordo: newGordo,
      boiMagro: newMagro,
      ingredientPrices: updatedIngs,
      date: today,
      trend,
    };
  });
}
