import { SimulationInputs } from '../types';

// ============================================================================
// INTERFACES ESPECÍFICAS DO MÓDULO DE ULTRASSOM & ABATE INTELIGENTE
// ============================================================================

export interface RTUAnimal {
  id: string;
  loteId?: string;
  raca: 'nelore' | 'cruzamento' | 'holandes';
  sexo: 'macho' | 'femea' | 'inteiro';
  frameSize: 'pequeno' | 'medio' | 'grande';
  pesoEntrada: number;
  dataEntrada: string;
  exames: RTUExam[];
  abateReal?: RTUSlaughterResult;
  isAmostra?: boolean;
}

export interface RTUExam {
  id: string;
  diaDeCocho: number;
  dataExame: string;
  aol: number;
  egs: number;
  imf: number;
  tecnicoId: string;
  equipamentoId: string;
  peso?: number;
}

export interface RTUContractRule {
  id: string;
  nomeFrigorifico: string;
  basePrecoArroba: number;
  pesoMinCarcacaKg: number;
  pesoMaxCarcacaKg: number;
  desagioPesoFora: number;
  gradeAcabamentoEGS: {
    categoria: '1_ausente' | '2_escassa' | '3_mediana' | '4_uniforme' | '5_excessiva';
    egsMinMm: number;
    egsMaxMm: number;
    bonificacaoMoeda: number;
    penalizacaoMoeda: number;
  }[];
  gradeMarmoreioIMF?: {
    imfMinPerc: number;
    imfMaxPerc: number;
    bonificacaoMoeda: number;
  }[];
}

export interface RTUSlaughterResult {
  animalId: string;
  dataAbate: string;
  pesoCarcacaQuenteReal: number;
  egsFrigorifico: '1_ausente' | '2_escassa' | '3_mediana' | '4_uniforme' | '5_excessiva';
  imfFrigorificoPerc: number;
  pHReal: number;
  precoEfetivoPago: number;
  receitaLiquidaReal: number;
  egsRealMm?: number;
  diasDeCocho?: number;
}

export interface RTUDecisionResult {
  animalId: string;
  tEstrelaDeterminista: number;
  tEstrelaRobusto: number;
  lucroHoje: number;
  lucroNoOtimo: number;
  egsProjetadoOtimo: number;
  pesoProjetadoOtimo: number;
  probabilidadePrejuizoHoje: number;
  probabilidadePrejuizoOtimo: number;
  drivers: {
    fator: string;
    impactoPercentual: number;
    direcao: 'acelerar' | 'postergar';
  }[];
}

export interface RTUModelCalibration {
  version: string;
  multiplierGmd: number;
  multiplierEgs: number;
  multiplierRendimento: number;
  maeCarcaca: number;
  rmseEgs: number;
  biasGeral: number;
  driftDetected: boolean;
  multiplierAol?: number;
  multiplierImf?: number;
}

export interface RTUAuditRecord {
  id: string;
  timestamp: string;
  usuarioId: string;
  loteId: string;
  hashEntradas: string;
  dadosSalvos: string;
  versaoModelo: string;
  versaoRegrasContrato: string;
}

export type CopulaType = 'clayton' | 'gaussian' | 'independent';

export interface LHSSimulationOptions {
  N: number;
  seed: number;
  errorTolerance: number;
  copulaType?: CopulaType;
  lambdaAversao?: number;
  advancedConfig?: RTUAdvancedDecisionConfig;
}

export interface RTUFuturesPoint {
  mesOffset: number; // 0, 1, 2, 3, 4, 5, 6 meses desde a entrada no cocho
  mesLabel: string;
  precoB3: number;
}

export interface RTUFuturesConfig {
  enabled: boolean;
  mode: 'curve' | 'seasonal';
  baseRegionalDiff: number; // R$/@ (ex: -12 MT, 0 SP)
  hedgeRatioPerc: number; // 0 a 100%
  hedgePriceArroba: number; // R$/@ travado na parcela com hedge
  curvaMensal: RTUFuturesPoint[];
  tendenciaSazonalMensalPerc: number; // %/mês quando mode === 'seasonal'
  usarDifusaoTemporal: boolean; // Escala dispersão por sqrt(Δt / T_ref)
}

export interface RTUBayTurnoverConfig {
  enabled: boolean;
  dailyOpportunityCost: number; // R$/cab/dia esperado do próximo lote
  vazioSanitarioDias: number; // Dias de intervalo entre lotes
}

export interface RTUAdvancedDecisionConfig {
  futures?: RTUFuturesConfig;
  bayTurnover?: RTUBayTurnoverConfig;
  useBayesianIndividual?: boolean;
  useUserRiskParams?: boolean;
  useThermalStress?: boolean;
}

export interface RTUBayesianAnimalProfile {
  gmdPrior: number;
  gmdPosterior: number;
  gmdPosteriorSd: number;
  bayesianWeightOnObs: number; // 0..1 peso das pesagens/exames sobre o prior
  egsMultIndividual: number;
  aolMultIndividual: number;
  rcAdjustmentPp: number;
  classificacaoDesempenho: 'cabeceira' | 'padrao' | 'fundo';
  observacoesPesoCount: number;
  observacoesRtuCount: number;
}

export interface RTUThermalStressImpact {
  active: boolean;
  statusClinico: string;
  thi: number;
  gmdLossPerc: number;
  cmsLossPerc: number;
}

export interface BlandAltmanResult {
  points: {
    animalId: string;
    media: number;
    diferenca: number;
    medidaRTU: number;
    medidaFrig: number;
  }[];
  meanBias: number;
  sdDiff: number;
  loaUpper: number;
  loaLower: number;
  sampleSize: number;
}

// ============================================================================
// REGRAS PADRÃO DE CLASSIFICAÇÃO E CONTRATO COMERCIAL
// ============================================================================

export const DEFAULT_CONTRACT_RULE: RTUContractRule = {
  id: 'c_jbs_qualidade_2026',
  nomeFrigorifico: 'Protocolo Qualidade Farol (Padrão)',
  basePrecoArroba: 340.00,
  pesoMinCarcacaKg: 240, // 16 @
  pesoMaxCarcacaKg: 360, // 24 @
  desagioPesoFora: 25.00,
  gradeAcabamentoEGS: [
    { categoria: '1_ausente', egsMinMm: 0, egsMaxMm: 0.99, bonificacaoMoeda: 0, penalizacaoMoeda: 30.00 },
    { categoria: '2_escassa', egsMinMm: 1.0, egsMaxMm: 2.99, bonificacaoMoeda: 0, penalizacaoMoeda: 12.00 },
    { categoria: '3_mediana', egsMinMm: 3.0, egsMaxMm: 5.99, bonificacaoMoeda: 5.00, penalizacaoMoeda: 0 },
    { categoria: '4_uniforme', egsMinMm: 6.0, egsMaxMm: 10.0, bonificacaoMoeda: 12.00, penalizacaoMoeda: 0 },
    { categoria: '5_excessiva', egsMinMm: 10.01, egsMaxMm: 25.0, bonificacaoMoeda: 0, penalizacaoMoeda: 18.00 }
  ],
  gradeMarmoreioIMF: [
    { imfMinPerc: 3.0, imfMaxPerc: 5.0, bonificacaoMoeda: 15.00 },
    { imfMinPerc: 5.0, imfMaxPerc: 12.0, bonificacaoMoeda: 25.00 }
  ]
};

export const CONTRACT_PRESETS: RTUContractRule[] = [
  DEFAULT_CONTRACT_RULE,
  {
    id: 'c_boi_china_export',
    nomeFrigorifico: 'Protocolo Boi China / Exportação',
    basePrecoArroba: 348.00,
    pesoMinCarcacaKg: 230, // 15.3 @
    pesoMaxCarcacaKg: 330, // 22 @
    desagioPesoFora: 20.00,
    gradeAcabamentoEGS: [
      { categoria: '1_ausente', egsMinMm: 0, egsMaxMm: 0.99, bonificacaoMoeda: 0, penalizacaoMoeda: 35.00 },
      { categoria: '2_escassa', egsMinMm: 1.0, egsMaxMm: 2.99, bonificacaoMoeda: 0, penalizacaoMoeda: 15.00 },
      { categoria: '3_mediana', egsMinMm: 3.0, egsMaxMm: 5.99, bonificacaoMoeda: 8.00, penalizacaoMoeda: 0 },
      { categoria: '4_uniforme', egsMinMm: 6.0, egsMaxMm: 10.0, bonificacaoMoeda: 10.00, penalizacaoMoeda: 0 },
      { categoria: '5_excessiva', egsMinMm: 10.01, egsMaxMm: 25.0, bonificacaoMoeda: 0, penalizacaoMoeda: 22.00 }
    ],
    gradeMarmoreioIMF: [
      { imfMinPerc: 3.0, imfMaxPerc: 5.0, bonificacaoMoeda: 5.00 },
      { imfMinPerc: 5.0, imfMaxPerc: 12.0, bonificacaoMoeda: 10.00 }
    ]
  },
  {
    id: 'c_mercado_interno_pesado',
    nomeFrigorifico: 'Mercado Interno (Carcaça Pesada)',
    basePrecoArroba: 336.00,
    pesoMinCarcacaKg: 255, // 17 @
    pesoMaxCarcacaKg: 405, // 27 @
    desagioPesoFora: 15.00,
    gradeAcabamentoEGS: [
      { categoria: '1_ausente', egsMinMm: 0, egsMaxMm: 0.99, bonificacaoMoeda: 0, penalizacaoMoeda: 22.00 },
      { categoria: '2_escassa', egsMinMm: 1.0, egsMaxMm: 2.99, bonificacaoMoeda: 0, penalizacaoMoeda: 8.00 },
      { categoria: '3_mediana', egsMinMm: 3.0, egsMaxMm: 5.99, bonificacaoMoeda: 3.00, penalizacaoMoeda: 0 },
      { categoria: '4_uniforme', egsMinMm: 6.0, egsMaxMm: 10.0, bonificacaoMoeda: 7.00, penalizacaoMoeda: 0 },
      { categoria: '5_excessiva', egsMinMm: 10.01, egsMaxMm: 25.0, bonificacaoMoeda: 0, penalizacaoMoeda: 12.00 }
    ],
    gradeMarmoreioIMF: [
      { imfMinPerc: 3.0, imfMaxPerc: 5.0, bonificacaoMoeda: 6.00 },
      { imfMinPerc: 5.0, imfMaxPerc: 12.0, bonificacaoMoeda: 12.00 }
    ]
  },
  {
    id: 'c_angus_marmoreio_prime',
    nomeFrigorifico: 'Programa Premium (Marmoreio & Uniforme)',
    basePrecoArroba: 352.00,
    pesoMinCarcacaKg: 245,
    pesoMaxCarcacaKg: 350,
    desagioPesoFora: 28.00,
    gradeAcabamentoEGS: [
      { categoria: '1_ausente', egsMinMm: 0, egsMaxMm: 0.99, bonificacaoMoeda: 0, penalizacaoMoeda: 40.00 },
      { categoria: '2_escassa', egsMinMm: 1.0, egsMaxMm: 2.99, bonificacaoMoeda: 0, penalizacaoMoeda: 18.00 },
      { categoria: '3_mediana', egsMinMm: 3.0, egsMaxMm: 5.99, bonificacaoMoeda: 8.00, penalizacaoMoeda: 0 },
      { categoria: '4_uniforme', egsMinMm: 6.0, egsMaxMm: 10.0, bonificacaoMoeda: 20.00, penalizacaoMoeda: 0 },
      { categoria: '5_excessiva', egsMinMm: 10.01, egsMaxMm: 25.0, bonificacaoMoeda: 0, penalizacaoMoeda: 16.00 }
    ],
    gradeMarmoreioIMF: [
      { imfMinPerc: 3.0, imfMaxPerc: 5.0, bonificacaoMoeda: 22.00 },
      { imfMinPerc: 5.0, imfMaxPerc: 12.0, bonificacaoMoeda: 38.00 }
    ]
  }
];

export const REGIONAL_BASIS_PRESETS: Record<string, number> = {
  SP: 0,
  PR: 3.5,
  MG: -8.0,
  MS: -9.0,
  GO: -11.5,
  MT: -13.0,
  RS: -9.5,
  SC: -4.0,
  BA: -12.0,
  TO: -15.0,
  PA: -14.0,
  RO: -25.0,
  MA: -14.0
};

export function classifyEgsFarol(
  egs: number
): '1_ausente' | '2_escassa' | '3_mediana' | '4_uniforme' | '5_excessiva' {
  if (egs < 1.0) return '1_ausente';
  if (egs < 3.0) return '2_escassa';
  if (egs < 6.0) return '3_mediana';
  if (egs <= 10.0) return '4_uniforme';
  return '5_excessiva';
}

export function getSlaughterEgsValue(abate: RTUSlaughterResult): number {
  if (abate.egsRealMm !== undefined && Number.isFinite(abate.egsRealMm)) {
    return abate.egsRealMm;
  }
  switch (abate.egsFrigorifico) {
    case '1_ausente':
      return 0.5;
    case '2_escassa':
      return 2.0;
    case '3_mediana':
      return 4.5;
    case '4_uniforme':
      return 8.0;
    case '5_excessiva':
    default:
      return 11.5;
  }
}

// ============================================================================
// MOTOR DE PREDIÇÃO BIOLÓGICA (MODELO NASEM 2016 / BR-CORTE)
// ============================================================================

export interface NASEMTissueParameters {
  racaCategoria: 'zebuina' | 'taurina' | 'cruzamento';
  pvRef: number;
  aolBaseRate: number;
  aolWeightExp: number;
  egsBaseRate: number;
  egsMaturityExp: number;
  imfBaseRate: number;
  imfMaturityExp: number;
}

export function getNASEMBreedParameters(
  raca: string,
  sexo: string = 'macho',
  frameSize: string = 'medio'
): NASEMTissueParameters {
  const racaLower = (raca || '').toLowerCase();

  let racaCategoria: 'zebuina' | 'taurina' | 'cruzamento' = 'zebuina';
  if (racaLower.includes('nelore') || racaLower.includes('zebu') || racaLower.includes('guzera') || racaLower.includes('gir')) {
    racaCategoria = 'zebuina';
  } else if (racaLower.includes('cruzam') || racaLower.includes('cruzad') || racaLower.includes('f1') || racaLower.includes('brangus') || racaLower.includes('braford')) {
    racaCategoria = 'cruzamento';
  } else if (racaLower.includes('holandes') || racaLower.includes('taurin') || racaLower.includes('europeu') || racaLower.includes('angus') || racaLower.includes('hereford')) {
    racaCategoria = 'taurina';
  }

  let pvRefBase = 500;
  if (racaCategoria === 'taurina') pvRefBase = 570;
  else if (racaCategoria === 'cruzamento') pvRefBase = 540;

  let frameMult = 1.0;
  if (frameSize === 'pequeno') frameMult = 0.90;
  else if (frameSize === 'grande') frameMult = 1.10;

  let sexoPvMult = 1.0;
  let sexAolMult = 1.0;
  let sexEgsMult = 1.0;
  let sexImfMult = 1.0;

  if (sexo === 'femea') {
    sexoPvMult = 0.88;
    sexAolMult = 0.92;
    sexEgsMult = 1.22;
    sexImfMult = 1.15;
  } else if (sexo === 'inteiro') {
    sexoPvMult = 1.12;
    sexAolMult = 1.15;
    sexEgsMult = 0.80;
    sexImfMult = 0.75;
  }

  const pvRef = pvRefBase * frameMult * sexoPvMult;

  if (racaCategoria === 'zebuina') {
    return {
      racaCategoria,
      pvRef,
      aolBaseRate: 0.128 * sexAolMult,
      aolWeightExp: 0.62,
      egsBaseRate: 0.022 * sexEgsMult,
      egsMaturityExp: 1.80,
      imfBaseRate: 0.0055 * sexImfMult,
      imfMaturityExp: 1.25,
    };
  } else if (racaCategoria === 'taurina') {
    return {
      racaCategoria,
      pvRef,
      aolBaseRate: 0.148 * sexAolMult,
      aolWeightExp: 0.66,
      egsBaseRate: 0.018 * sexEgsMult,
      egsMaturityExp: 1.60,
      imfBaseRate: 0.0125 * sexImfMult,
      imfMaturityExp: 1.15,
    };
  } else {
    return {
      racaCategoria: 'cruzamento',
      pvRef,
      aolBaseRate: 0.158 * sexAolMult,
      aolWeightExp: 0.65,
      egsBaseRate: 0.024 * sexEgsMult,
      egsMaturityExp: 1.70,
      imfBaseRate: 0.0092 * sexImfMult,
      imfMaturityExp: 1.20,
    };
  }
}

/**
 * Eficiência marginal instantânea do GMD ao longo dos dias de cocho.
 */
export function computeMarginalGmd(baseGmd: number, dia: number): number {
  const eff = Math.max(0.60, 1 - 0.0011 * Math.max(0, dia));
  return Math.max(0.05, baseGmd) * eff;
}

/**
 * Integra o ganho de Peso Vivo dia a dia de `fromDay` até `toDay`,
 * evitando a distorção de aplicar a eficiência terminal retroativamente a todo Δt.
 */
export function integrateLiveWeightGain(baseGmd: number, fromDay: number, toDay: number): number {
  if (toDay <= fromDay || baseGmd <= 0) return 0;
  const start = Math.max(0, fromDay);
  const wholeStart = Math.floor(start);
  const wholeEnd = Math.floor(toDay);
  let gain = 0;

  if (wholeEnd === wholeStart) {
    gain += (toDay - start) * computeMarginalGmd(baseGmd, (start + toDay) / 2);
    return gain;
  }

  // Primeiro passo fracionário, se houver
  if (start > wholeStart) {
    const frac = (wholeStart + 1) - start;
    gain += frac * computeMarginalGmd(baseGmd, wholeStart + 1);
  }

  const firstFull = start > wholeStart ? wholeStart + 2 : wholeStart + 1;
  for (let d = firstFull; d <= wholeEnd; d++) {
    gain += computeMarginalGmd(baseGmd, d);
  }

  // Passo final fracionário, se houver
  if (toDay > wholeEnd) {
    const frac = toDay - wholeEnd;
    gain += frac * computeMarginalGmd(baseGmd, toDay);
  }

  return gain;
}

// ============================================================================
// CURVA FUTURA B3, ESTRESSE TÉRMICO (ITH), GIRO DE BAIA & BAYESIANO INDIVIDUAL
// ============================================================================

export function buildDefaultFuturesCurve(baseSpotArroba: number, startDateStr?: string): RTUFuturesPoint[] {
  const safeBase = Math.max(80, baseSpotArroba || 340);
  const startDate = startDateStr ? new Date(startDateStr + 'T12:00:00') : new Date();
  const validStart = Number.isNaN(startDate.getTime()) ? new Date() : startDate;

  // Fatores sazonais leves de entressafra/carrego típico B3 (% acumulado vs M0)
  const seasonalOffsetsPct = [0, 0.8, 1.7, 2.5, 3.1, 3.5, 3.8];
  const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

  return seasonalOffsetsPct.map((pct, idx) => {
    const dt = new Date(validStart.getFullYear(), validStart.getMonth() + idx, 1);
    const label = idx === 0
      ? `Spot (${monthNames[dt.getMonth()]}/${String(dt.getFullYear()).slice(-2)})`
      : `M+${idx} (${monthNames[dt.getMonth()]}/${String(dt.getFullYear()).slice(-2)})`;
    return {
      mesOffset: idx,
      mesLabel: label,
      precoB3: Math.round(safeBase * (1 + pct / 100) * 100) / 100
    };
  });
}

export function resolveArrobaAtDay(
  dia: number,
  baseSpotArroba: number,
  futures?: RTUFuturesConfig
): { marketExpectedArroba: number; effectiveBaseArroba: number; hedgeRatio: number; hedgePrice: number } {
  const safeSpot = Math.max(80, baseSpotArroba || 340);
  if (!futures || !futures.enabled) {
    return {
      marketExpectedArroba: safeSpot,
      effectiveBaseArroba: safeSpot,
      hedgeRatio: 0,
      hedgePrice: safeSpot
    };
  }

  const mesExact = Math.max(0, dia) / 30.4167;
  const basis = Number.isFinite(futures.baseRegionalDiff) ? futures.baseRegionalDiff : 0;
  let marketExpectedArroba = safeSpot + basis;

  if (futures.mode === 'curve' && futures.curvaMensal && futures.curvaMensal.length > 0) {
    const pts = [...futures.curvaMensal].sort((a, b) => a.mesOffset - b.mesOffset);
    if (mesExact <= pts[0].mesOffset) {
      marketExpectedArroba = pts[0].precoB3 + basis;
    } else if (mesExact >= pts[pts.length - 1].mesOffset) {
      marketExpectedArroba = pts[pts.length - 1].precoB3 + basis;
    } else {
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        if (mesExact >= p0.mesOffset && mesExact <= p1.mesOffset) {
          const span = Math.max(1e-6, p1.mesOffset - p0.mesOffset);
          const w = (mesExact - p0.mesOffset) / span;
          marketExpectedArroba = p0.precoB3 + (p1.precoB3 - p0.precoB3) * w + basis;
          break;
        }
      }
    }
  } else {
    const monthlyRate = (futures.tendenciaSazonalMensalPerc || 0) / 100;
    marketExpectedArroba = safeSpot * Math.pow(1 + monthlyRate, mesExact) + basis;
  }

  marketExpectedArroba = Math.max(80, marketExpectedArroba);
  const hedgeRatio = Math.min(1, Math.max(0, (futures.hedgeRatioPerc || 0) / 100));
  const hedgePrice = futures.hedgePriceArroba > 0 ? futures.hedgePriceArroba : marketExpectedArroba;
  const effectiveBaseArroba = hedgeRatio * hedgePrice + (1 - hedgeRatio) * marketExpectedArroba;

  return {
    marketExpectedArroba,
    effectiveBaseArroba: Math.max(80, effectiveBaseArroba),
    hedgeRatio,
    hedgePrice
  };
}

export function computeHorizonVolatilityScale(
  dia: number,
  currentDia: number,
  refHorizonDays: number,
  usarDifusaoTemporal: boolean = true
): number {
  if (!usarDifusaoTemporal) return 1.0;
  const safeRef = Math.max(30, refHorizonDays || 90);
  if (dia <= currentDia) {
    // Passado/presente tem incerteza residual mínima em comparação ao horizonte futuro
    return 0.25 * Math.sqrt(Math.max(1, dia) / safeRef);
  }
  const dtRemaining = Math.max(5, dia - currentDia);
  return Math.sqrt(dtRemaining / safeRef);
}

export function computeThermalStressImpact(
  raca: string,
  inputs: SimulationInputs,
  useThermalStress: boolean = true
): RTUThermalStressImpact {
  const active = Boolean(useThermalStress && inputs.ativarEstresseTermico);
  const thi = Number.isFinite(inputs.averageThi) ? Number(inputs.averageThi) : 72;
  if (!active) {
    return {
      active: false,
      statusClinico: 'Conforto Térmico (ITH desativado)',
      thi,
      gmdLossPerc: 0,
      cmsLossPerc: 0
    };
  }

  const racaLower = (raca || inputs.raca || 'nelore').toLowerCase();
  let statusClinico = 'Conforto Térmico';
  let gmdLossPerc = 0;
  let cmsLossPerc = 0;

  if (racaLower.includes('nelore') || racaLower.includes('zebu')) {
    if (thi <= 75) {
      statusClinico = 'Conforto Térmico';
    } else if (thi <= 79) {
      statusClinico = 'Estresse Térmico Leve';
      gmdLossPerc = (thi - 75) * 1.5;
      cmsLossPerc = (thi - 75) * 1.0;
    } else if (thi <= 84) {
      statusClinico = 'Estresse Térmico Severo';
      gmdLossPerc = 6.0 + (thi - 79) * 3.5;
      cmsLossPerc = 4.0 + (thi - 79) * 2.2;
    } else {
      statusClinico = 'Emergência (Risco Elevado)';
      gmdLossPerc = 23.5 + (thi - 84) * 6.0;
      cmsLossPerc = 15.0 + (thi - 84) * 4.0;
    }
  } else if (racaLower.includes('cruzam') || racaLower.includes('f1')) {
    if (thi <= 72) {
      statusClinico = 'Conforto Térmico';
    } else if (thi <= 78) {
      statusClinico = 'Estresse Térmico Leve';
      gmdLossPerc = (thi - 72) * 2.0;
      cmsLossPerc = (thi - 72) * 1.2;
    } else if (thi <= 84) {
      statusClinico = 'Estresse Térmico Severo';
      gmdLossPerc = 12.0 + (thi - 78) * 4.5;
      cmsLossPerc = 7.2 + (thi - 78) * 2.8;
    } else {
      statusClinico = 'Emergência (Risco Elevado)';
      gmdLossPerc = 39.0 + (thi - 84) * 7.5;
      cmsLossPerc = 24.0 + (thi - 84) * 5.0;
    }
  } else {
    if (thi <= 70) {
      statusClinico = 'Conforto Térmico';
    } else if (thi <= 78) {
      statusClinico = 'Estresse Térmico Leve';
      gmdLossPerc = (thi - 70) * 2.8;
      cmsLossPerc = (thi - 70) * 1.8;
    } else if (thi <= 84) {
      statusClinico = 'Estresse Térmico Severo';
      gmdLossPerc = 22.4 + (thi - 78) * 5.5;
      cmsLossPerc = 14.4 + (thi - 78) * 3.8;
    } else {
      statusClinico = 'Emergência (Risco Elevado)';
      gmdLossPerc = 55.4 + (thi - 84) * 9.0;
      cmsLossPerc = 37.2 + (thi - 84) * 6.0;
    }
  }

  return {
    active: true,
    statusClinico,
    thi,
    gmdLossPerc: Math.min(95, Math.max(0, gmdLossPerc)),
    cmsLossPerc: Math.min(75, Math.max(0, cmsLossPerc))
  };
}

/**
 * Estima o GMD latente e eficiência individual de tecidos via atualização Bayesiana conjugada
 * (Prior do lote/dieta + Verossimilhança das pesagens e evolução de AOL/EGS nos exames RTU).
 */
export function estimateIndividualBayesianProfile(
  animal: RTUAnimal,
  baseGmdLot: number,
  inputs: SimulationInputs,
  calibration: Pick<RTUModelCalibration, 'multiplierGmd' | 'multiplierEgs' | 'multiplierAol'>,
  useThermalStress: boolean = true
): RTUBayesianAnimalProfile {
  const thermal = computeThermalStressImpact(animal.raca, inputs, useThermalStress);
  const gmdPriorRaw = Math.max(0.25, baseGmdLot * (calibration.multiplierGmd || 1.0) * (1 - thermal.gmdLossPerc / 100));
  const priorSd = Math.max(0.12, Math.min(0.45, inputs.desviosPadrao?.gmd || 0.22));
  const priorPrec = 1 / (priorSd * priorSd);

  const exames = [...(animal.exames || [])].sort((a, b) => a.diaDeCocho - b.diaDeCocho);
  const weighedExams = exames.filter(ex => ex.diaDeCocho > 0 && ex.peso !== undefined && ex.peso > 0);

  let weightedGmdSum = 0;
  let obsPrecTotal = 0;
  const sigmaWeighKg = 6.0; // Erro típico de balança + enchimento ruminal

  if (weighedExams.length > 0 && animal.pesoEntrada > 0) {
    // Intervalo total entrada -> último exame com peso (menor ruído relativo)
    const lastW = weighedExams[weighedExams.length - 1];
    const dtTotal = Math.max(1, lastW.diaDeCocho);
    const gmdTotal = (lastW.peso! - animal.pesoEntrada) / dtTotal;
    const varObsTotal = (2 * sigmaWeighKg * sigmaWeighKg) / (dtTotal * dtTotal);
    const precTotal = 1 / Math.max(0.0025, varObsTotal);
    weightedGmdSum += gmdTotal * precTotal;
    obsPrecTotal += precTotal;

    // Se houver pesagem intermediária recente, agrega informação de tendência recente
    if (weighedExams.length >= 2) {
      const prevW = weighedExams[weighedExams.length - 2];
      const dtRecent = lastW.diaDeCocho - prevW.diaDeCocho;
      if (dtRecent >= 10) {
        const gmdRecent = (lastW.peso! - prevW.peso!) / dtRecent;
        const varRecent = (2 * sigmaWeighKg * sigmaWeighKg) / (dtRecent * dtRecent);
        const precRecent = 0.5 / Math.max(0.004, varRecent);
        weightedGmdSum += gmdRecent * precRecent;
        obsPrecTotal += precRecent;
      }
    }
  }

  // Sinal auxiliar de musculosidade (AOL) e EGS nos exames RTU
  const nasem = getNASEMBreedParameters(animal.raca, animal.sexo, animal.frameSize);
  let egsMultInd = 1.0;
  let aolMultInd = 1.0;

  if (exames.length > 0) {
    const latest = exames[exames.length - 1];
    const dof = Math.max(1, latest.diaDeCocho);
    const expectedGain = integrateLiveWeightGain(gmdPriorRaw, 0, dof);
    const expectedPvMid = animal.pesoEntrada + 0.5 * expectedGain;
    const matRatio = Math.min(1.30, Math.max(0.60, expectedPvMid / nasem.pvRef));

    const expectedEgsStart = nasem.racaCategoria === 'zebuina' ? 1.2 : 1.5;
    const expectedAolStart = nasem.racaCategoria === 'zebuina' ? 48.0 : 54.0;
    const expectedEgs = expectedEgsStart + expectedGain * nasem.egsBaseRate * Math.pow(matRatio, nasem.egsMaturityExp) * (calibration.multiplierEgs || 1.0);
    const expectedAol = expectedAolStart + expectedGain * nasem.aolBaseRate * Math.pow(matRatio, 0.30) * (calibration.multiplierAol ?? 1.0);

    // Shrinkage Bayesiano em direção a 1.0 (peso cresce com dias de cocho observados)
    const timeTrust = Math.min(0.65, dof / (dof + 45));
    if (expectedEgs > 0.3 && latest.egs > 0.2) {
      const rawEgsRatio = Math.max(0.65, Math.min(1.45, latest.egs / expectedEgs));
      egsMultInd = (1 - timeTrust) * 1.0 + timeTrust * rawEgsRatio;
    }
    if (expectedAol > 20 && latest.aol > 15) {
      const rawAolRatio = Math.max(0.75, Math.min(1.30, latest.aol / expectedAol));
      aolMultInd = (1 - timeTrust) * 1.0 + timeTrust * rawAolRatio;
    }

    // Se o animal não tiver pesagem, AOL observada oferece sinal suave (±10%) sobre vigor de crescimento
    if (weighedExams.length === 0 && dof >= 15) {
      const aolSignalGmd = gmdPriorRaw * (0.5 + 0.5 * aolMultInd);
      const pseudoPrec = (priorPrec * 0.25) * Math.min(1, dof / 45);
      weightedGmdSum += aolSignalGmd * pseudoPrec;
      obsPrecTotal += pseudoPrec;
    }
  }

  const totalPrec = priorPrec + obsPrecTotal;
  const rawGmdPost = (priorPrec * gmdPriorRaw + weightedGmdSum) / totalPrec;
  const gmdPosterior = Math.max(
    Math.max(0.35, gmdPriorRaw * 0.60),
    Math.min(Math.min(2.65, gmdPriorRaw * 1.45), rawGmdPost)
  );
  const gmdPosteriorSd = Math.sqrt(1 / totalPrec);
  const bayesianWeightOnObs = obsPrecTotal / totalPrec;

  // Ajuste individual conservador de rendimento de carcaça (±1.5 pp) pela musculosidade/acabamento RTU
  const rcAdjustmentPp = Math.max(
    -1.5,
    Math.min(1.5, ((aolMultInd - 1.0) * 5.0) + ((egsMultInd - 1.0) * 2.0))
  );

  const ratioVsPrior = gmdPosterior / Math.max(0.1, gmdPriorRaw);
  let classificacaoDesempenho: 'cabeceira' | 'padrao' | 'fundo' = 'padrao';
  if (ratioVsPrior >= 1.06) classificacaoDesempenho = 'cabeceira';
  else if (ratioVsPrior <= 0.94) classificacaoDesempenho = 'fundo';

  return {
    gmdPrior: Math.round(gmdPriorRaw * 100) / 100,
    gmdPosterior: Math.round(gmdPosterior * 100) / 100,
    gmdPosteriorSd: Math.round(gmdPosteriorSd * 1000) / 1000,
    bayesianWeightOnObs: Math.round(bayesianWeightOnObs * 1000) / 1000,
    egsMultIndividual: Math.round(egsMultInd * 1000) / 1000,
    aolMultIndividual: Math.round(aolMultInd * 1000) / 1000,
    rcAdjustmentPp: Math.round(rcAdjustmentPp * 100) / 100,
    classificacaoDesempenho,
    observacoesPesoCount: weighedExams.length,
    observacoesRtuCount: exames.length
  };
}

/**
 * Calcula automaticamente o custo de oportunidade diário do giro de baia (R$/cab/dia)
 * a partir dos parâmetros do confinamento.
 */
export function computeAutoBayDailyOpportunity(
  inputs: SimulationInputs,
  contract: RTUContractRule,
  vazioSanitarioDias: number = 6
): number {
  const safeTempo = Math.max(30, inputs.tempoAlimentacao || 90);
  const { survivalRate, racaoDiaBase, operacionalSemRacaoDiaBase } = computeDailyOperationalCost(inputs);
  const thermal = computeThermalStressImpact(inputs.raca || 'nelore', inputs, true);
  const effGmd = Math.max(0.2, (inputs.gmd || 1.4) * (1 - thermal.gmdLossPerc / 100));
  const pesoFinal = (inputs.pesoVivoInicial || 350) + integrateLiveWeightGain(effGmd, 0, safeTempo);
  const pesoReal = pesoFinal * (1 - (inputs.quebraPesoTransportePerc || 0) / 100);
  const rc = Math.max(45, inputs.rendimentoCarcaca || 54);
  const arrobas = (pesoReal * (rc / 100)) / 15;
  const basePrice = contract.basePrecoArroba > 0 ? contract.basePrecoArroba : (inputs.precoBoiGordo || 340);
  const receitaVenda = arrobas * basePrice;
  const bonif = receitaVenda * (Math.max(0, inputs.bonificacaoPerc || 0) / 100);
  const esterco = Math.max(0, (inputs.precoEsterco || 0) * (inputs.quantidadeEsterco || 0));

  const compraBase = Math.max(0, inputs.precoBoiMagro || 0);
  const comCompra = compraBase * ((inputs.comissaoCompraPerc || 0) / 100);
  const custoCompra = (compraBase + comCompra) / survivalRate;
  const custoFixoEntrada = ((inputs.custoSanidadePorBoi || 0) + (inputs.fretePorAnimal || 0)) / survivalRate;
  const custoAlim = (racaoDiaBase * safeTempo) / survivalRate;
  const custoOp = (operacionalSemRacaoDiaBase * safeTempo) / survivalRate;
  const capMedio = custoCompra + custoFixoEntrada + 0.5 * (custoAlim + custoOp);
  const custoCap = capMedio * (Math.pow(1 + Math.max(0, inputs.tmaAnual || 0) / 100, safeTempo / 365) - 1);
  const taxas = receitaVenda * (((inputs.funruralPerc || 0) + (inputs.comissaoVendaPerc || 0)) / 100);

  const lucroCiclo = (receitaVenda + bonif + esterco) - (custoCompra + custoFixoEntrada + custoAlim + custoOp + custoCap + taxas);
  const cicloTotalDias = safeTempo + Math.max(0, vazioSanitarioDias);
  return Math.max(0, Math.round((lucroCiclo / cicloTotalDias) * 100) / 100);
}

/**
 * Rendimento de Carcaça dinâmico ao longo do confinamento, saturando suavemente
 * acima da meta configurada pelo usuário sem impor piso artificial fixo.
 */
export function computeDynamicCarcassYield(
  dia: number,
  inputs: SimulationInputs,
  calibration: Pick<RTUModelCalibration, 'multiplierRendimento'>,
  rcAdjustmentPp: number = 0
): number {
  const safeTempoAlim = Math.max(1, inputs.tempoAlimentacao || 90);
  const rcIni = Math.max(30, inputs.rendimentoCarcacaInicial || 48);
  const rcAlvo = Math.max(rcIni, inputs.rendimentoCarcaca || 54);
  const tRatio = Math.min(1.15, Math.max(0, dia) / safeTempoAlim);
  const rcCalculado = rcIni + (rcAlvo - rcIni) * tRatio;
  const rcTeto = Math.min(62.0, rcAlvo + Math.max(0.5, (rcAlvo - rcIni) * 0.15));
  const baseRc = Math.min(rcTeto, rcCalculado) * (calibration.multiplierRendimento || 1.0);
  return Math.max(42.0, Math.min(63.5, baseRc + rcAdjustmentPp));
}

/**
 * Calcula custos operacionais diários por animal (alinhado ao simulationService, incluindo redução de CMS sob estresse térmico).
 */
export function computeDailyOperationalCost(
  inputs: SimulationInputs,
  useThermalStress: boolean = true,
  raca?: string
): {
  survivalRate: number;
  racaoDiaBase: number;
  operacionalSemRacaoDiaBase: number;
  custoTotalDiaSobrevivente: number;
  thermalImpact: RTUThermalStressImpact;
} {
  const survivalRate = Math.max(0.01, 1 - Math.min(99, Math.max(0, inputs.taxaMortalidade || 0)) / 100);
  const fatorSobras = 1 + Math.max(0, inputs.sobrasCochoPerc || 0) / 100;
  const thermalImpact = computeThermalStressImpact(raca || inputs.raca || 'nelore', inputs, useThermalStress);
  const cmsFactor = 1 - thermalImpact.cmsLossPerc / 100;

  const racaoDiaBase =
    ((Math.max(0, inputs.cmsVolumoso * cmsFactor) * Math.max(0, inputs.precoVolumoso)) +
      (Math.max(0, inputs.cmsConcentrado * cmsFactor) * Math.max(0, inputs.precoConcentrado))) *
    fatorSobras;

  const cap = Math.max(1, inputs.capacidadeEstatica || 1);
  const safeTempoAlim = Math.max(1, inputs.tempoAlimentacao || 90);
  const diasMes = 30.4167;

  const maoDeObraMes =
    inputs.boisMaoDeObra && inputs.boisMaoDeObra > 0
      ? ((inputs.salarioMinimo || 0) * (1 + (inputs.encargosTrabalhistas || 0) / 100)) / inputs.boisMaoDeObra
      : 0;
  const maoDeObraDia = maoDeObraMes / diasMes;
  const dieselDia = (inputs.dieselLitrosCabecaDia || 0) * (inputs.precoDiesel || 0);
  const outrosDia = (inputs.outrosDespesasValor || 0) / safeTempoAlim;

  const fixoMensalTotal =
    (inputs.proLaboreMes || 0) +
    (inputs.energiaEletricaMes || 0) +
    (inputs.segurosMes || 0) +
    (inputs.reparosManutencaoMes || 0) +
    (inputs.assistenciaTecnicaMes || 0) +
    (inputs.itrMes || 0) +
    (inputs.financiamentoMes || 0) +
    (inputs.depreciacaoMes || 0);
  const fixoDia = fixoMensalTotal / (cap * diasMes);

  const operacionalSemRacaoDiaBase = maoDeObraDia + dieselDia + outrosDia + fixoDia;
  const custoTotalDiaSobrevivente = (racaoDiaBase + operacionalSemRacaoDiaBase) / survivalRate;

  return {
    survivalRate,
    racaoDiaBase,
    operacionalSemRacaoDiaBase,
    custoTotalDiaSobrevivente,
    thermalImpact
  };
}

export interface ProjectGrowthStochasticOverrides {
  arrobaByDay?: (dia: number) => number;
  feedCostMultByDay?: (dia: number) => number;
  gmdOverride?: number;
  bayesianProfile?: RTUBayesianAnimalProfile;
}

/**
 * Calcula a evolução biológica e financeira individual ajustada pelos exames RTU,
 * atualização Bayesiana individual, curva futura B3/hedge, estresse térmico e bônus de Parâmetros.
 */
export function projectAnimalGrowth(
  animal: RTUAnimal,
  inputs: SimulationInputs,
  contract: RTUContractRule,
  calibration: RTUModelCalibration,
  prolongarDias: number = 150,
  lotExamsSummary?: Map<number, { avgEgs: number; avgAol: number; avgImf: number; avgPeso: number; avgPesoEntrada: number }>,
  targetGrid?: number[],
  advancedConfig?: RTUAdvancedDecisionConfig,
  stochasticOverrides?: ProjectGrowthStochasticOverrides
): { dia: number; peso: number; aol: number; egs: number; imf: number; lucro: number; classificacao: string }[] {
  const results: { dia: number; peso: number; aol: number; egs: number; imf: number; lucro: number; classificacao: string }[] = [];

  const useThermalStress = advancedConfig?.useThermalStress ?? true;
  const useBayesian = advancedConfig?.useBayesianIndividual ?? true;

  const bayesianProfile =
    stochasticOverrides?.bayesianProfile ??
    (useBayesian
      ? estimateIndividualBayesianProfile(animal, inputs.gmd, inputs, calibration, useThermalStress)
      : undefined);

  const thermal = computeThermalStressImpact(animal.raca, inputs, useThermalStress);
  const defaultGmd = Math.max(0.05, inputs.gmd * (calibration.multiplierGmd || 1.0) * (1 - thermal.gmdLossPerc / 100));
  const baseGmd = Math.max(
    0.05,
    stochasticOverrides?.gmdOverride ?? (bayesianProfile ? bayesianProfile.gmdPosterior : defaultGmd)
  );
  const rcAdjustmentPp = bayesianProfile ? bayesianProfile.rcAdjustmentPp : 0;

  const nasemParams = getNASEMBreedParameters(animal.raca, animal.sexo, animal.frameSize);

  let egsInicial = nasemParams.racaCategoria === 'zebuina' ? 1.2 : 1.5;
  let aolInicial = nasemParams.racaCategoria === 'zebuina' ? 48.0 : 54.0;
  let imfInicial = nasemParams.racaCategoria === 'taurina' ? 1.8 : 1.1;

  // Ordena exames cronologicamente e consolida múltiplos exames no mesmo dia
  const examesOrdenados = [...(animal.exames || [])].sort((a, b) => a.diaDeCocho - b.diaDeCocho);
  const examesPorDia = new Map<number, RTUExam[]>();
  examesOrdenados.forEach(ex => {
    const arr = examesPorDia.get(ex.diaDeCocho) || [];
    arr.push(ex);
    examesPorDia.set(ex.diaDeCocho, arr);
  });

  const multEgs = (calibration.multiplierEgs || 1.0) * (bayesianProfile ? bayesianProfile.egsMultIndividual : 1.0);
  const multAol = (calibration.multiplierAol ?? 1.0) * (bayesianProfile ? bayesianProfile.aolMultIndividual : 1.0);
  const multImf = calibration.multiplierImf ?? 1.0;

  const examesConsolidados = Array.from(examesPorDia.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([dia, list]) => {
      const n = list.length;
      const avgEgs = list.reduce((s, ex) => s + Math.max(0.2, ex.egs), 0) / n;
      const avgAol = list.reduce((s, ex) => s + Math.max(20, ex.aol), 0) / n;
      const avgImf = list.reduce((s, ex) => s + Math.max(0.1, ex.imf), 0) / n;
      const pesos = list.filter(ex => ex.peso !== undefined && ex.peso > 0);
      const avgPeso = pesos.length > 0 ? pesos.reduce((s, ex) => s + (ex.peso || 0), 0) / pesos.length : undefined;

      return {
        diaDeCocho: dia,
        egs: avgEgs * (calibration.multiplierEgs || 1.0),
        aol: avgAol * (calibration.multiplierAol ?? 1.0),
        imf: avgImf * multImf,
        peso: avgPeso
      };
    });

  if (examesConsolidados.length > 0) {
    const primeiro = examesConsolidados[0];
    egsInicial = Math.min(2.0, primeiro.egs * 0.85);
    aolInicial = Math.min(60.0, primeiro.aol * 0.90);
    imfInicial = Math.min(2.0, primeiro.imf * 0.88);
  }

  const pesoEntradaSafe = Math.max(100, animal.pesoEntrada || inputs.pesoVivoInicial || 350);
  const knownPoints: { dia: number; egs: number; aol: number; imf: number; peso: number }[] = [
    { dia: 0, egs: egsInicial, aol: aolInicial, imf: imfInicial, peso: pesoEntradaSafe }
  ];

  examesConsolidados.forEach(ex => {
    const pesoExame =
      ex.peso && ex.peso > 0
        ? ex.peso
        : pesoEntradaSafe + integrateLiveWeightGain(baseGmd, 0, ex.diaDeCocho);

    if (ex.diaDeCocho === 0) {
      knownPoints[0] = {
        dia: 0,
        egs: ex.egs,
        aol: ex.aol,
        imf: ex.imf,
        peso: ex.peso && ex.peso > 0 ? ex.peso : pesoEntradaSafe
      };
    } else {
      knownPoints.push({
        dia: ex.diaDeCocho,
        egs: ex.egs,
        aol: ex.aol,
        imf: ex.imf,
        peso: pesoExame
      });
    }
  });

  if (lotExamsSummary) {
    lotExamsSummary.forEach((lotSum, lotDia) => {
      if (!knownPoints.some(p => p.dia === lotDia)) {
        const fatorAnimal = lotSum.avgPesoEntrada > 0 ? pesoEntradaSafe / lotSum.avgPesoEntrada : 1.0;
        const pesoEst =
          lotSum.avgPeso > 0
            ? lotSum.avgPeso * fatorAnimal
            : pesoEntradaSafe + integrateLiveWeightGain(baseGmd, 0, lotDia);

        knownPoints.push({
          dia: lotDia,
          egs: lotSum.avgEgs,
          aol: lotSum.avgAol * fatorAnimal,
          imf: lotSum.avgImf,
          peso: pesoEst
        });
      }
    });
  }

  knownPoints.sort((a, b) => a.dia - b.dia);

  const lastPoint = knownPoints[knownPoints.length - 1];
  const lastExamDia = lastPoint.dia;

  const baseDays = Array.from({ length: Math.floor(prolongarDias / 5) + 1 }, (_, i) => i * 5);
  const knownDays = knownPoints.map(p => p.dia);
  const daysToEvaluate = targetGrid
    ? Array.from(new Set([...targetGrid, ...knownDays])).sort((a, b) => a - b)
    : Array.from(new Set([...baseDays, ...knownDays])).sort((a, b) => a - b);

  // Custos operacionais diários consistentes (incluindo ITH sobre CMS)
  const { survivalRate, racaoDiaBase, operacionalSemRacaoDiaBase } = computeDailyOperationalCost(inputs, useThermalStress, animal.raca);
  const precoBoiMagroPorKg = (inputs.precoBoiMagro || 0) / Math.max(1, inputs.pesoVivoInicial || pesoEntradaSafe);
  const custoCompraBase = pesoEntradaSafe * precoBoiMagroPorKg;
  const comissaoCompraBase = custoCompraBase * ((inputs.comissaoCompraPerc || 0) / 100);
  const custoCompra = (custoCompraBase + comissaoCompraBase) / survivalRate;
  const custoEntradaFixo = ((inputs.custoSanidadePorBoi || 0) + (inputs.fretePorAnimal || 0)) / survivalRate;

  // Créditos adicionais de Parâmetros (esterco proporcional aos dias e carbono evitado sobre ganho de peso)
  const safeTempoRef = Math.max(30, inputs.tempoAlimentacao || 90);
  const receitaEstercoDia = (Math.max(0, inputs.precoEsterco || 0) * Math.max(0, inputs.quantidadeEsterco || 0)) / safeTempoRef;
  const msTotalDia = Math.max(0, inputs.cmsVolumoso * 0.30 + inputs.cmsConcentrado * 0.88) * (1 - thermal.cmsLossPerc / 100);
  const ch4DiaKg = (inputs.cmsVolumoso * 0.30 * 22 + inputs.cmsConcentrado * 0.88 * 12) * (1 - thermal.cmsLossPerc / 100) / 1000;
  const bonificacaoParamsPerc = Math.max(0, inputs.bonificacaoPerc || 0) / 100;

  // Ordenar faixas de marmoreio por bônus decrescente para evitar lacunas entre faixas
  const tiersImfDesc = [...(contract.gradeMarmoreioIMF || [])].sort((a, b) => b.bonificacaoMoeda - a.bonificacaoMoeda);

  for (const dia of daysToEvaluate) {
    let egs = 0;
    let aol = 0;
    let imf = 0;
    let pesoVivo = 0;

    if (dia <= lastExamDia) {
      const pLeft = [...knownPoints].reverse().find(p => p.dia <= dia);
      const pRight = knownPoints.find(p => p.dia >= dia);

      if (pLeft && pRight && pLeft.dia !== pRight.dia) {
        const t = (dia - pLeft.dia) / (pRight.dia - pLeft.dia);
        egs = pLeft.egs + (pRight.egs - pLeft.egs) * t;
        aol = pLeft.aol + (pRight.aol - pLeft.aol) * t;
        imf = pLeft.imf + (pRight.imf - pLeft.imf) * t;
        pesoVivo = pLeft.peso + (pRight.peso - pLeft.peso) * t;
      } else if (pLeft) {
        egs = pLeft.egs;
        aol = pLeft.aol;
        imf = pLeft.imf;
        pesoVivo = pLeft.peso;
      } else {
        egs = egsInicial;
        aol = aolInicial;
        imf = imfInicial;
        pesoVivo = pesoEntradaSafe;
      }
    } else {
      // Integração incremental diária do ganho de peso vivo após o último exame
      const ganhoPV = integrateLiveWeightGain(baseGmd, lastExamDia, dia);
      pesoVivo = lastPoint.peso + ganhoPV;

      // Índice de maturidade médio entre o último exame e o dia alvo (ponto médio reduz viés discreto)
      const pvMedio = 0.5 * (lastPoint.peso + pesoVivo);
      const ratioMaturidade = Math.min(1.30, Math.max(0.60, pvMedio / nasemParams.pvRef));

      const taxaAolPorKgPV = nasemParams.aolBaseRate * Math.pow(ratioMaturidade, 0.30) * multAol;
      aol = Math.min(125.0, Math.max(lastPoint.aol, lastPoint.aol + ganhoPV * taxaAolPorKgPV));

      const taxaEgsPorKgPV = nasemParams.egsBaseRate * Math.pow(ratioMaturidade, nasemParams.egsMaturityExp) * multEgs;
      egs = Math.min(22.0, Math.max(lastPoint.egs, lastPoint.egs + ganhoPV * taxaEgsPorKgPV));

      const taxaImfPorKgPV = nasemParams.imfBaseRate * Math.pow(ratioMaturidade, nasemParams.imfMaturityExp) * multImf;
      imf = Math.min(12.0, Math.max(lastPoint.imf, lastPoint.imf + ganhoPV * taxaImfPorKgPV));
    }

    const classificacao = classifyEgsFarol(egs);

    // Conversão para Peso de Carcaça Quente (PCQ)
    const rcCorrente = computeDynamicCarcassYield(dia, inputs, calibration, rcAdjustmentPp);
    const pesoVivoFinalReal = pesoVivo * (1 - (inputs.quebraPesoTransportePerc || 0) / 100);
    const pesoCarcacaKg = pesoVivoFinalReal * (rcCorrente / 100);
    const arrobasAtuais = pesoCarcacaKg / 15;

    // Arroba-base do dia (curva B3/sazonal + hedge ou choque estocástico)
    const baseArrobaDia = stochasticOverrides?.arrobaByDay
      ? stochasticOverrides.arrobaByDay(dia)
      : resolveArrobaAtDay(dia, contract.basePrecoArroba, advancedConfig?.futures).effectiveBaseArroba;

    let precoArrobaEfetivo = baseArrobaDia;
    if (pesoCarcacaKg < contract.pesoMinCarcacaKg || pesoCarcacaKg > contract.pesoMaxCarcacaKg) {
      precoArrobaEfetivo -= contract.desagioPesoFora;
    }

    const regraEgs = contract.gradeAcabamentoEGS.find(r => r.categoria === classificacao);
    if (regraEgs) {
      precoArrobaEfetivo += regraEgs.bonificacaoMoeda;
      precoArrobaEfetivo -= regraEgs.penalizacaoMoeda;
    }

    if (tiersImfDesc.length > 0) {
      const bonusImf = tiersImfDesc.find(r => imf >= r.imfMinPerc);
      if (bonusImf) {
        precoArrobaEfetivo += bonusImf.bonificacaoMoeda;
      }
    }

    precoArrobaEfetivo = Math.max(0, precoArrobaEfetivo);
    const receitaVendaBase = arrobasAtuais * precoArrobaEfetivo;
    const receitaBonificacaoParams = receitaVendaBase * bonificacaoParamsPerc;
    const receitaEstercoAcum = receitaEstercoDia * dia;

    let receitaCarbonoAcum = 0;
    if ((inputs.precoCreditoCarbono || 0) > 0 && msTotalDia > 0) {
      const ganhoPositivo = Math.max(0, pesoVivo - pesoEntradaSafe);
      const linhaBaseCh4 = ganhoPositivo * (65 / 150);
      const ch4Confinamento = ch4DiaKg * dia;
      const tCo2Evitado = Math.max(0, (linhaBaseCh4 - ch4Confinamento) * 28) / 1000;
      receitaCarbonoAcum = tCo2Evitado * (inputs.precoCreditoCarbono || 0);
    }

    const receitaBruta = receitaVendaBase + receitaBonificacaoParams + receitaEstercoAcum + receitaCarbonoAcum;

    // Custos acumulados ajustados por mortalidade + choque de dieta no horizonte + TMA
    const feedPast = Math.min(dia, lastExamDia) * racaoDiaBase;
    const feedFutureDays = Math.max(0, dia - lastExamDia);
    const feedFutureMult = stochasticOverrides?.feedCostMultByDay ? stochasticOverrides.feedCostMultByDay(dia) : 1.0;
    const custoAlimentacaoAcum = (feedPast + feedFutureDays * racaoDiaBase * feedFutureMult) / survivalRate;

    const custoOperacionalAcum = (operacionalSemRacaoDiaBase * dia) / survivalRate;
    const capitalMedioEmpregado = custoCompra + custoEntradaFixo + 0.5 * (custoAlimentacaoAcum + custoOperacionalAcum);
    const custoOportunidadeBoiAcum =
      capitalMedioEmpregado * (Math.pow(1 + Math.max(0, inputs.tmaAnual || 0) / 100, dia / 365) - 1);

    const custoTotalBoi = custoCompra + custoEntradaFixo + custoAlimentacaoAcum + custoOperacionalAcum + custoOportunidadeBoiAcum;
    const funruralTotal = receitaVendaBase * ((inputs.funruralPerc || 0) / 100);
    const comissaoVenda = receitaVendaBase * ((inputs.comissaoVendaPerc || 0) / 100);

    const lucroProjetado = receitaBruta - custoTotalBoi - funruralTotal - comissaoVenda;

    results.push({
      dia,
      peso: Math.round(pesoVivo * 10) / 10,
      aol: Math.round(aol * 10) / 10,
      egs: Math.round(egs * 100) / 100,
      imf: Math.round(imf * 100) / 100,
      lucro: Math.round(lucroProjetado * 100) / 100,
      classificacao
    });
  }

  return results;
}

// ============================================================================
// MOTOR PROBABILÍSTICO: LHS + CÓPULA DE CLAYTON / GAUSSIANA (IMAN-CONOVER)
// ============================================================================

const MIN_SLAUGHTER_FEEDLOT_DAYS = 30;

function buildEvaluationDays(horizon: number, extraDays: number[] = []): number[] {
  const safeHorizon = Math.max(150, Math.ceil(horizon / 5) * 5);
  const grid: number[] = [];
  for (let d = 0; d <= safeHorizon; d += 5) {
    grid.push(d);
  }
  const validExtra = extraDays.filter(d => Number.isFinite(d) && d >= 0 && d <= safeHorizon);
  return Array.from(new Set([...grid, ...validExtra])).sort((a, b) => a - b);
}

export interface DecisionSelectionCandidate {
  dia: number;
  lucroDeterministico: number;
  lucroMedio: number;
  probabilidadePrejuizo: number;
  cvar95: number;
}

export interface DecisionSelectionResult {
  tEstrelaDeterminista: number;
  tEstrelaRobusto: number;
  minDecisionDia: number;
  feasibleRiskFound: boolean;
}

/**
 * Seleciona os dias ótimos de abate (determinístico e estocástico robusto via CVaR 95%)
 * respeitando estritamente a causalidade temporal (dia >= diaAtual) e a carência
 * mínima de adaptação/terminação em confinamento (>= 30 dias), evitando recomendar Dia 0.
 */
export function selectOptimalSlaughterDays(
  candidates: DecisionSelectionCandidate[],
  currentAnimalDia: number,
  errorTolerance: number,
  lambdaAversao: number,
  basePrecoArroba: number,
  bayDailyOpportunityCost: number = 0
): DecisionSelectionResult {
  if (!candidates || candidates.length === 0) {
    const fallbackDay = Math.max(MIN_SLAUGHTER_FEEDLOT_DAYS, Math.max(0, currentAnimalDia));
    return {
      tEstrelaDeterminista: fallbackDay,
      tEstrelaRobusto: fallbackDay,
      minDecisionDia: fallbackDay,
      feasibleRiskFound: false
    };
  }

  const sorted = [...candidates].sort((a, b) => a.dia - b.dia);
  const minDecisionDia = Math.max(MIN_SLAUGHTER_FEEDLOT_DAYS, Math.max(0, currentAnimalDia));

  let feasiblePool = sorted.filter(c => c.dia >= minDecisionDia);
  if (feasiblePool.length === 0) {
    feasiblePool = [sorted[sorted.length - 1]];
  }

  const bayRent = Math.max(0, bayDailyOpportunityCost || 0);

  // 1) Ótimo determinístico ajustado pelo giro de baia: max L(t) - pi_baia * t
  let tEstrelaDeterminista = feasiblePool[0].dia;
  let maxLucroDet = -Infinity;
  for (const c of feasiblePool) {
    const objDet = c.lucroDeterministico - bayRent * c.dia;
    if (objDet > maxLucroDet + 0.5) {
      maxLucroDet = objDet;
      tEstrelaDeterminista = c.dia;
    }
  }

  // 2) Ótimo estocástico robusto ajustado pelo giro de baia:
  // max [ E[L(t)] - pi_baia * t ] - λ * CVaR95(t)   s.a. P(L(t) < 0) <= α
  const maxRiskPct = Math.max(0, errorTolerance * 100);
  let tEstrelaRobusto = tEstrelaDeterminista;
  let maxLucroRobusto = -Infinity;
  let feasibleRiskFound = false;

  const riskExcessPenaltyPerPct = Math.max(15, (basePrecoArroba || 340) * 0.05);
  let bestFallbackDay = feasiblePool[0].dia;
  let bestFallbackUtility = -Infinity;

  for (const c of feasiblePool) {
    const lucroRobustecido = (c.lucroMedio - bayRent * c.dia) - lambdaAversao * c.cvar95;

    if (c.probabilidadePrejuizo <= maxRiskPct) {
      if (!feasibleRiskFound || lucroRobustecido > maxLucroRobusto + 0.5) {
        feasibleRiskFound = true;
        maxLucroRobusto = lucroRobustecido;
        tEstrelaRobusto = c.dia;
      }
    }

    const excessRiskPct = Math.max(0, c.probabilidadePrejuizo - maxRiskPct);
    const penalizedUtility = lucroRobustecido - excessRiskPct * riskExcessPenaltyPerPct;
    if (penalizedUtility > bestFallbackUtility + 0.5) {
      bestFallbackUtility = penalizedUtility;
      bestFallbackDay = c.dia;
    }
  }

  if (!feasibleRiskFound) {
    tEstrelaRobusto = bestFallbackDay;
  }

  return {
    tEstrelaDeterminista,
    tEstrelaRobusto,
    minDecisionDia,
    feasibleRiskFound
  };
}

export function resolveEffectiveStochasticParams(
  inputs: SimulationInputs,
  useUserRiskParams: boolean = true
): {
  sdGmd: number;
  sdBoiGordo: number;
  cvFeed: number;
  sdRc: number;
  corrMatrix: number[][];
} {
  const dp = inputs.desviosPadrao || {};
  const sdGmd = useUserRiskParams && dp.gmd > 0 ? Math.min(0.60, Math.max(0.05, dp.gmd)) : 0.18;
  const sdBoiGordo = useUserRiskParams && dp.precoBoiGordo > 0 ? Math.min(60, Math.max(4, dp.precoBoiGordo)) : 17.0;

  const baseConc = Math.max(0.05, inputs.precoConcentrado || 1.5);
  const cvFeed =
    useUserRiskParams && dp.precoConcentrado > 0
      ? Math.min(0.45, Math.max(0.03, dp.precoConcentrado / baseConc))
      : 0.15;

  const sdRc =
    useUserRiskParams && dp.rendimentoCarcaca > 0
      ? Math.min(4.5, Math.max(0.5, dp.rendimentoCarcaca))
      : 1.85;

  const getPairCorr = (k1: string, k2: string, fallback: number): number => {
    if (!useUserRiskParams || !inputs.correlacoes) return fallback;
    const direct = inputs.correlacoes[k1]?.[k2];
    const reverse = inputs.correlacoes[k2]?.[k1];
    const val = typeof direct === 'number' ? direct : typeof reverse === 'number' ? reverse : fallback;
    return Number.isFinite(val) ? Math.max(-0.90, Math.min(0.90, val)) : fallback;
  };

  // Ordem das 5 dimensões: [0] GMD, [1] Boi Gordo, [2] Concentrado/Dieta, [3] RC, [4] EGS
  const r01 = getPairCorr('gmd', 'precoBoiGordo', 0.0);
  const r02 = getPairCorr('gmd', 'precoConcentrado', 0.0);
  const r03 = getPairCorr('gmd', 'rendimentoCarcaca', 0.45);
  const r04 = getPairCorr('gmd', 'egs', 0.35);
  const r12 = getPairCorr('precoBoiGordo', 'precoConcentrado', -0.15);
  const r13 = getPairCorr('precoBoiGordo', 'rendimentoCarcaca', 0.0);
  const r14 = 0.0;
  const r23 = 0.0;
  const r24 = 0.0;
  const r34 = 0.25;

  const corrMatrix = [
    [1.0, r01, r02, r03, r04],
    [r01, 1.0, r12, r13, r14],
    [r02, r12, 1.0, r23, r24],
    [r03, r13, r23, 1.0, r34],
    [r04, r14, r24, r34, 1.0]
  ];

  return { sdGmd, sdBoiGordo, cvFeed, sdRc, corrMatrix };
}

function buildStochasticSamples(
  N: number,
  rng: SimpleRandomGenerator,
  inputs: SimulationInputs,
  calibration: RTUModelCalibration,
  copulaType: CopulaType = 'clayton',
  advancedConfig?: RTUAdvancedDecisionConfig,
  gmdCenterOverride?: number,
  gmdSdOverride?: number
) {
  const useUserRisk = advancedConfig?.useUserRiskParams ?? true;
  const stochParams = resolveEffectiveStochasticParams(inputs, useUserRisk);

  const lhsMatrix = generateLHSMatrix(N, 5, rng);
  const pairedMatrix = applyDependenceCopula(lhsMatrix, copulaType, rng, stochParams.corrMatrix);

  const gmdMean = Math.max(0.35, Math.min(2.5, gmdCenterOverride ?? (inputs.gmd || 1.4)));
  const gmdSd = Math.max(0.06, gmdSdOverride ?? stochParams.sdGmd);
  const amostrasGMD = pairedMatrix[0].map(u => qNormalTruncated(u, gmdMean, gmdSd, 0.35, 2.65));

  // Choques padronizados com média 0 e variância 1 para difusão temporal sigma * sqrt(Δt/T_ref)
  const zBoiLaplace = pairedMatrix[1].map(u => qLaplace(u, 0, 1 / Math.SQRT2));
  const zFeedNormal = pairedMatrix[2].map(u => qNormal(u, 0, 1));

  const rcAlvo = Math.max(46, Math.min(60, inputs.rendimentoCarcaca || 54));
  // Beta(12,12) tem DP = 0.10 => escala = sdRc / 0.10 produz desvio-padrão exato = sdRc
  const rcScale = stochParams.sdRc / 0.10;
  const amostrasRendimento = pairedMatrix[3].map(u => {
    const betaCentered = qBeta(u, 12, 12) - 0.5;
    return Math.max(44, Math.min(63, rcAlvo + betaCentered * rcScale));
  });

  const baseEgsMult = calibration.multiplierEgs || 1.0;
  const amostrasEgsMult = pairedMatrix[4].map(u => baseEgsMult * qNormalTruncated(u, 1.0, 0.08, 0.75, 1.25));

  return {
    sdBoiGordo: stochParams.sdBoiGordo,
    cvFeed: stochParams.cvFeed,
    amostrasGMD,
    zBoiLaplace,
    zFeedNormal,
    amostrasRendimento,
    amostrasEgsMult
  };
}

export function runLHSUltrasoundSimulation(
  animal: RTUAnimal,
  inputs: SimulationInputs,
  contract: RTUContractRule,
  calibration: RTUModelCalibration,
  options: LHSSimulationOptions
): {
  lucroMedioPorDia: Record<number, number>;
  lucroP10: Record<number, number>;
  lucroP90: Record<number, number>;
  probabilidadePrejuizo: Record<number, number>;
  tEstrelaDeterminista: number;
  tEstrelaRobusto: number;
  minDecisionDia: number;
  feasibleRiskFound: boolean;
  var95: Record<number, number>;
  cvar95: Record<number, number>;
  egsP10?: Record<number, number>;
  egsP90?: Record<number, number>;
  aolP10?: Record<number, number>;
  aolP90?: Record<number, number>;
  imfP10?: Record<number, number>;
  imfP90?: Record<number, number>;
  pesoP10?: Record<number, number>;
  pesoP90?: Record<number, number>;
} {
  const N = Math.max(20, Math.floor(options.N || 500));
  const rng = new SimpleRandomGenerator(options.seed);
  const copulaType: CopulaType = options.copulaType ?? 'clayton';
  const lambdaAversao = options.lambdaAversao ?? 0.20;
  const adv = options.advancedConfig;
  const useBayesian = adv?.useBayesianIndividual ?? true;
  const useThermalStress = adv?.useThermalStress ?? true;
  const usarDifusao = adv?.futures?.usarDifusaoTemporal ?? true;

  const examDaysRaw = (animal.exames || []).map(ex => ex.diaDeCocho).filter(d => Number.isFinite(d) && d >= 0);
  const maxExamDia = examDaysRaw.length > 0 ? Math.max(...examDaysRaw) : 0;
  const horizon = Math.max(150, Math.ceil((maxExamDia + 45) / 5) * 5);
  const diasDisponiveis = buildEvaluationDays(horizon, examDaysRaw);

  const bayesianProfile = useBayesian
    ? estimateIndividualBayesianProfile(animal, inputs.gmd, inputs, calibration, useThermalStress)
    : undefined;

  const lucroPorDiaAmostras: Record<number, number[]> = {};
  const pesoPorDiaAmostras: Record<number, number[]> = {};
  const egsPorDiaAmostras: Record<number, number[]> = {};
  const aolPorDiaAmostras: Record<number, number[]> = {};
  const imfPorDiaAmostras: Record<number, number[]> = {};

  diasDisponiveis.forEach(d => {
    lucroPorDiaAmostras[d] = [];
    pesoPorDiaAmostras[d] = [];
    egsPorDiaAmostras[d] = [];
    aolPorDiaAmostras[d] = [];
    imfPorDiaAmostras[d] = [];
  });

  const {
    sdBoiGordo,
    cvFeed,
    amostrasGMD,
    zBoiLaplace,
    zFeedNormal,
    amostrasRendimento,
    amostrasEgsMult
  } = buildStochasticSamples(
    N,
    rng,
    inputs,
    calibration,
    copulaType,
    adv,
    bayesianProfile?.gmdPosterior,
    bayesianProfile?.gmdPosteriorSd
  );

  const refHorizon = Math.max(30, inputs.tempoAlimentacao || 90);
  const arrobaCache = new Map<number, ReturnType<typeof resolveArrobaAtDay>>();
  const volScaleCache = new Map<number, number>();
  diasDisponiveis.forEach(d => {
    arrobaCache.set(d, resolveArrobaAtDay(d, contract.basePrecoArroba, adv?.futures));
    volScaleCache.set(d, computeHorizonVolatilityScale(d, maxExamDia, refHorizon, usarDifusao));
  });

  for (let i = 0; i < N; i++) {
    const iterInputs: SimulationInputs = {
      ...inputs,
      gmd: amostrasGMD[i],
      rendimentoCarcaca: amostrasRendimento[i]
    };

    const iterCalibration: RTUModelCalibration = {
      ...calibration,
      multiplierEgs: amostrasEgsMult[i]
    };

    const zBoi = zBoiLaplace[i];
    const zFeed = zFeedNormal[i];

    const trajetoria = projectAnimalGrowth(
      animal,
      iterInputs,
      contract,
      iterCalibration,
      horizon,
      undefined,
      diasDisponiveis,
      adv,
      {
        gmdOverride: amostrasGMD[i],
        bayesianProfile,
        arrobaByDay: (dia: number) => {
          const info = arrobaCache.get(dia) || resolveArrobaAtDay(dia, contract.basePrecoArroba, adv?.futures);
          const scale = volScaleCache.get(dia) ?? computeHorizonVolatilityScale(dia, maxExamDia, refHorizon, usarDifusao);
          const spotSim = Math.max(80, info.marketExpectedArroba + sdBoiGordo * scale * zBoi);
          return info.hedgeRatio * info.hedgePrice + (1 - info.hedgeRatio) * spotSim;
        },
        feedCostMultByDay: (dia: number) => {
          const scale = volScaleCache.get(dia) ?? computeHorizonVolatilityScale(dia, maxExamDia, refHorizon, usarDifusao);
          const sigmaLog = Math.sqrt(Math.log(1 + Math.pow(cvFeed * scale, 2)));
          return Math.exp(-0.5 * sigmaLog * sigmaLog + sigmaLog * zFeed);
        }
      }
    );

    trajetoria.forEach(pt => {
      if (lucroPorDiaAmostras[pt.dia]) {
        lucroPorDiaAmostras[pt.dia].push(pt.lucro);
        pesoPorDiaAmostras[pt.dia].push(pt.peso);
        egsPorDiaAmostras[pt.dia].push(pt.egs);
        aolPorDiaAmostras[pt.dia].push(pt.aol);
        imfPorDiaAmostras[pt.dia].push(pt.imf);
      }
    });
  }

  const lucroMedioPorDia: Record<number, number> = {};
  const lucroP10: Record<number, number> = {};
  const lucroP90: Record<number, number> = {};
  const probabilidadePrejuizo: Record<number, number> = {};
  const var95: Record<number, number> = {};
  const cvar95: Record<number, number> = {};
  const egsP10: Record<number, number> = {};
  const egsP90: Record<number, number> = {};
  const aolP10: Record<number, number> = {};
  const aolP90: Record<number, number> = {};
  const imfP10: Record<number, number> = {};
  const imfP90: Record<number, number> = {};
  const pesoP10: Record<number, number> = {};
  const pesoP90: Record<number, number> = {};

  const trajetoriaPadrao = projectAnimalGrowth(animal, inputs, contract, calibration, horizon, undefined, diasDisponiveis, adv);
  const lucroDetMap = new Map<number, number>(trajetoriaPadrao.map(pt => [pt.dia, pt.lucro]));

  const p10Idx = Math.min(N - 1, Math.max(0, Math.floor(N * 0.1)));
  const p90Idx = Math.min(N - 1, Math.max(0, Math.floor(N * 0.9)));
  const p05Idx = Math.min(N - 1, Math.max(0, Math.floor(N * 0.05)));
  const tailCount = Math.max(1, Math.floor(N * 0.05));

  const decisionCandidates: DecisionSelectionCandidate[] = [];

  diasDisponiveis.forEach(dia => {
    const amostras = lucroPorDiaAmostras[dia].sort((a, b) => a - b);
    if (amostras.length === 0) return;

    const soma = amostras.reduce((acc, v) => acc + v, 0);
    const media = soma / N;
    lucroMedioPorDia[dia] = Math.round(media * 100) / 100;
    lucroP10[dia] = Math.round(amostras[p10Idx] * 100) / 100;
    lucroP90[dia] = Math.round(amostras[p90Idx] * 100) / 100;

    const egsAmostras = egsPorDiaAmostras[dia].sort((a, b) => a - b);
    const aolAmostras = aolPorDiaAmostras[dia].sort((a, b) => a - b);
    const imfAmostras = imfPorDiaAmostras[dia].sort((a, b) => a - b);
    const pesoAmostras = pesoPorDiaAmostras[dia].sort((a, b) => a - b);

    egsP10[dia] = Math.round(egsAmostras[p10Idx] * 100) / 100;
    egsP90[dia] = Math.round(egsAmostras[p90Idx] * 100) / 100;
    aolP10[dia] = Math.round(aolAmostras[p10Idx] * 10) / 10;
    aolP90[dia] = Math.round(aolAmostras[p90Idx] * 10) / 10;
    imfP10[dia] = Math.round(imfAmostras[p10Idx] * 100) / 100;
    imfP90[dia] = Math.round(imfAmostras[p90Idx] * 100) / 100;
    pesoP10[dia] = Math.round(pesoAmostras[p10Idx] * 10) / 10;
    pesoP90[dia] = Math.round(pesoAmostras[p90Idx] * 10) / 10;

    const prejuizos = amostras.filter(v => v < 0).length;
    const riscoDia = Math.round((prejuizos / N) * 1000) / 10;
    probabilidadePrejuizo[dia] = riscoDia;

    const varValor = amostras[p05Idx];
    var95[dia] = Math.round(Math.abs(Math.min(0, varValor)) * 100) / 100;

    const pioresAmostras = amostras.slice(0, tailCount);
    const cvarValor = pioresAmostras.reduce((acc, v) => acc + v, 0) / pioresAmostras.length;
    cvar95[dia] = Math.round(Math.abs(Math.min(0, cvarValor)) * 100) / 100;

    decisionCandidates.push({
      dia,
      lucroDeterministico: lucroDetMap.get(dia) ?? media,
      lucroMedio: media,
      probabilidadePrejuizo: riscoDia,
      cvar95: cvar95[dia]
    });
  });

  const bayRentDaily = adv?.bayTurnover?.enabled ? Math.max(0, adv.bayTurnover.dailyOpportunityCost || 0) : 0;

  const {
    tEstrelaDeterminista,
    tEstrelaRobusto,
    minDecisionDia,
    feasibleRiskFound
  } = selectOptimalSlaughterDays(
    decisionCandidates,
    maxExamDia,
    options.errorTolerance,
    lambdaAversao,
    contract.basePrecoArroba,
    bayRentDaily
  );

  return {
    lucroMedioPorDia,
    lucroP10,
    lucroP90,
    probabilidadePrejuizo,
    tEstrelaDeterminista,
    tEstrelaRobusto,
    minDecisionDia,
    feasibleRiskFound,
    var95,
    cvar95,
    egsP10,
    egsP90,
    aolP10,
    aolP90,
    imfP10,
    imfP90,
    pesoP10,
    pesoP90
  };
}

export function runLHSLotSimulation(
  animals: RTUAnimal[],
  inputs: SimulationInputs,
  contract: RTUContractRule,
  calibration: RTUModelCalibration,
  options: LHSSimulationOptions
): {
  dia: number;
  lucroMedio: number;
  lucroP10: number;
  lucroP90: number;
  probabilidadePrejuizo: number;
  var95: number;
  cvar95: number;
  aol: number;
  egs: number;
  imf: number;
  peso: number;
  egsP10: number;
  egsP90: number;
  aolP10: number;
  aolP90: number;
  imfP10: number;
  imfP90: number;
  pesoP10?: number;
  pesoP90?: number;
}[] {
  const N = Math.max(20, Math.floor(options.N || 200));
  const rng = new SimpleRandomGenerator(options.seed);
  const copulaType: CopulaType = options.copulaType ?? 'clayton';
  const adv = options.advancedConfig;
  const useBayesian = adv?.useBayesianIndividual ?? true;
  const useThermalStress = adv?.useThermalStress ?? true;
  const usarDifusao = adv?.futures?.usarDifusaoTemporal ?? true;

  if (animals.length === 0) return [];

  const examDaysLote = Array.from(new Set(animals.flatMap(a => a.exames.map(ex => ex.diaDeCocho)))).filter(d => Number.isFinite(d) && d >= 0);
  const maxExamDiaLote = examDaysLote.length > 0 ? Math.max(...examDaysLote) : 0;
  const horizon = Math.max(150, Math.ceil((maxExamDiaLote + 45) / 5) * 5);
  const diasDisponiveis = buildEvaluationDays(horizon, examDaysLote);

  const lotExamsSummary = new Map<number, { avgEgs: number; avgAol: number; avgImf: number; avgPeso: number; avgPesoEntrada: number }>();
  const avgPesoEntradaLote = animals.reduce((sum, a) => sum + a.pesoEntrada, 0) / animals.length;

  examDaysLote.forEach(dia => {
    const examsOnDia = animals.flatMap(a => a.exames.filter(ex => ex.diaDeCocho === dia));
    if (examsOnDia.length > 0) {
      let sumEgs = 0, sumAol = 0, sumImf = 0, sumPeso = 0, countPeso = 0;
      examsOnDia.forEach(ex => {
        sumEgs += Math.max(0.2, ex.egs) * (calibration.multiplierEgs || 1.0);
        sumAol += Math.max(20, ex.aol) * (calibration.multiplierAol ?? 1.0);
        sumImf += Math.max(0.1, ex.imf) * (calibration.multiplierImf ?? 1.0);
        if (ex.peso && ex.peso > 0) {
          sumPeso += ex.peso;
          countPeso++;
        }
      });
      lotExamsSummary.set(dia, {
        avgEgs: sumEgs / examsOnDia.length,
        avgAol: sumAol / examsOnDia.length,
        avgImf: sumImf / examsOnDia.length,
        avgPeso: countPeso > 0 ? sumPeso / countPeso : 0,
        avgPesoEntrada: avgPesoEntradaLote
      });
    }
  });

  const {
    sdBoiGordo,
    cvFeed,
    amostrasGMD,
    zBoiLaplace,
    zFeedNormal,
    amostrasRendimento,
    amostrasEgsMult
  } = buildStochasticSamples(N, rng, inputs, calibration, copulaType, adv);

  const refHorizon = Math.max(30, inputs.tempoAlimentacao || 90);
  const arrobaCache = new Map<number, ReturnType<typeof resolveArrobaAtDay>>();
  const volScaleCache = new Map<number, number>();
  diasDisponiveis.forEach(d => {
    arrobaCache.set(d, resolveArrobaAtDay(d, contract.basePrecoArroba, adv?.futures));
    volScaleCache.set(d, computeHorizonVolatilityScale(d, maxExamDiaLote, refHorizon, usarDifusao));
  });

  const lucroLoteAmostras: Record<number, number[]> = {};
  const egsLoteAmostras: Record<number, number[]> = {};
  const aolLoteAmostras: Record<number, number[]> = {};
  const imfLoteAmostras: Record<number, number[]> = {};
  const pesoLoteAmostras: Record<number, number[]> = {};

  const aolAcumulado: Record<number, number> = {};
  const egsAcumulado: Record<number, number> = {};
  const imfAcumulado: Record<number, number> = {};
  const pesoAcumulado: Record<number, number> = {};

  diasDisponiveis.forEach(d => {
    lucroLoteAmostras[d] = Array(N).fill(0);
    egsLoteAmostras[d] = Array(N).fill(0);
    aolLoteAmostras[d] = Array(N).fill(0);
    imfLoteAmostras[d] = Array(N).fill(0);
    pesoLoteAmostras[d] = Array(N).fill(0);
    aolAcumulado[d] = 0;
    egsAcumulado[d] = 0;
    imfAcumulado[d] = 0;
    pesoAcumulado[d] = 0;
  });

  animals.forEach(animal => {
    const bayesianProfile = useBayesian
      ? estimateIndividualBayesianProfile(animal, inputs.gmd, inputs, calibration, useThermalStress)
      : undefined;
    const gmdRatio = bayesianProfile ? bayesianProfile.gmdPosterior / Math.max(0.2, bayesianProfile.gmdPrior) : 1.0;

    const projPadrao = projectAnimalGrowth(animal, inputs, contract, calibration, horizon, lotExamsSummary, diasDisponiveis, adv, {
      bayesianProfile
    });
    projPadrao.forEach(pt => {
      if (aolAcumulado[pt.dia] !== undefined) {
        aolAcumulado[pt.dia] += pt.aol;
        egsAcumulado[pt.dia] += pt.egs;
        imfAcumulado[pt.dia] += pt.imf;
        pesoAcumulado[pt.dia] += pt.peso;
      }
    });

    for (let i = 0; i < N; i++) {
      const animalIterGmd = Math.max(0.35, Math.min(2.65, amostrasGMD[i] * gmdRatio));
      const iterInputs: SimulationInputs = {
        ...inputs,
        gmd: animalIterGmd,
        rendimentoCarcaca: amostrasRendimento[i]
      };

      const iterCalibration: RTUModelCalibration = {
        ...calibration,
        multiplierEgs: amostrasEgsMult[i]
      };

      const zBoi = zBoiLaplace[i];
      const zFeed = zFeedNormal[i];

      const trajetoria = projectAnimalGrowth(
        animal,
        iterInputs,
        contract,
        iterCalibration,
        horizon,
        lotExamsSummary,
        diasDisponiveis,
        adv,
        {
          gmdOverride: animalIterGmd,
          bayesianProfile,
          arrobaByDay: (dia: number) => {
            const info = arrobaCache.get(dia) || resolveArrobaAtDay(dia, contract.basePrecoArroba, adv?.futures);
            const scale = volScaleCache.get(dia) ?? computeHorizonVolatilityScale(dia, maxExamDiaLote, refHorizon, usarDifusao);
            const spotSim = Math.max(80, info.marketExpectedArroba + sdBoiGordo * scale * zBoi);
            return info.hedgeRatio * info.hedgePrice + (1 - info.hedgeRatio) * spotSim;
          },
          feedCostMultByDay: (dia: number) => {
            const scale = volScaleCache.get(dia) ?? computeHorizonVolatilityScale(dia, maxExamDiaLote, refHorizon, usarDifusao);
            const sigmaLog = Math.sqrt(Math.log(1 + Math.pow(cvFeed * scale, 2)));
            return Math.exp(-0.5 * sigmaLog * sigmaLog + sigmaLog * zFeed);
          }
        }
      );

      trajetoria.forEach(pt => {
        if (lucroLoteAmostras[pt.dia] !== undefined) {
          lucroLoteAmostras[pt.dia][i] += pt.lucro;
          egsLoteAmostras[pt.dia][i] += pt.egs;
          aolLoteAmostras[pt.dia][i] += pt.aol;
          imfLoteAmostras[pt.dia][i] += pt.imf;
          pesoLoteAmostras[pt.dia][i] += pt.peso;
        }
      });
    }
  });

  const numAnimals = animals.length;
  const p10Idx = Math.min(N - 1, Math.max(0, Math.floor(N * 0.1)));
  const p90Idx = Math.min(N - 1, Math.max(0, Math.floor(N * 0.9)));
  const p05Idx = Math.min(N - 1, Math.max(0, Math.floor(N * 0.05)));
  const tailCount = Math.max(1, Math.floor(N * 0.05));

  return diasDisponiveis.map(dia => {
    const amostrasLotePorCabeca = lucroLoteAmostras[dia].map(v => v / numAnimals).sort((a, b) => a - b);
    const lucroMedio = amostrasLotePorCabeca.reduce((acc, v) => acc + v, 0) / N;
    const lucroP10 = amostrasLotePorCabeca[p10Idx];
    const lucroP90 = amostrasLotePorCabeca[p90Idx];
    const prejuizosLote = amostrasLotePorCabeca.filter(v => v < 0).length;
    const probabilidadePrejuizo = (prejuizosLote / N) * 100;

    const varValor = amostrasLotePorCabeca[p05Idx];
    const var95 = Math.round(Math.abs(Math.min(0, varValor)) * 100) / 100;
    const piores = amostrasLotePorCabeca.slice(0, tailCount);
    const cvarValor = piores.reduce((acc, v) => acc + v, 0) / piores.length;
    const cvar95 = Math.round(Math.abs(Math.min(0, cvarValor)) * 100) / 100;

    const egsIter = egsLoteAmostras[dia].map(v => v / numAnimals).sort((a, b) => a - b);
    const aolIter = aolLoteAmostras[dia].map(v => v / numAnimals).sort((a, b) => a - b);
    const imfIter = imfLoteAmostras[dia].map(v => v / numAnimals).sort((a, b) => a - b);
    const pesoIter = pesoLoteAmostras[dia].map(v => v / numAnimals).sort((a, b) => a - b);

    return {
      dia,
      lucroMedio: Math.round(lucroMedio * 100) / 100,
      lucroP10: Math.round(lucroP10 * 100) / 100,
      lucroP90: Math.round(lucroP90 * 100) / 100,
      probabilidadePrejuizo: Math.round(probabilidadePrejuizo * 10) / 10,
      var95,
      cvar95,
      aol: Math.round((aolAcumulado[dia] / numAnimals) * 10) / 10,
      egs: Math.round((egsAcumulado[dia] / numAnimals) * 100) / 100,
      imf: Math.round((imfAcumulado[dia] / numAnimals) * 100) / 100,
      peso: Math.round((pesoAcumulado[dia] / numAnimals) * 10) / 10,
      egsP10: Math.round(egsIter[p10Idx] * 100) / 100,
      egsP90: Math.round(egsIter[p90Idx] * 100) / 100,
      aolP10: Math.round(aolIter[p10Idx] * 10) / 10,
      aolP90: Math.round(aolIter[p90Idx] * 10) / 10,
      imfP10: Math.round(imfIter[p10Idx] * 100) / 100,
      imfP90: Math.round(imfIter[p90Idx] * 100) / 100,
      pesoP10: Math.round(pesoIter[p10Idx] * 10) / 10,
      pesoP90: Math.round(pesoIter[p90Idx] * 10) / 10,
    };
  });
}

// ============================================================================
// MATEMÁTICA E DISTRIBUIÇÕES AUXILIARES DO MOTOR ESTOCÁSTICO
// ============================================================================

class SimpleRandomGenerator {
  private m_w: number;
  private m_z: number;

  constructor(seed: number) {
    const safeSeed = Number.isFinite(seed) ? Math.abs(Math.floor(seed)) >>> 0 : 42;
    this.m_w = ((safeSeed + 11111111) >>> 0) || 11111111;
    this.m_z = ((safeSeed + 99999999) >>> 0) || 99999999;
  }

  random(): number {
    this.m_z = (36969 * (this.m_z & 65535) + (this.m_z >>> 16)) >>> 0;
    this.m_w = (18000 * (this.m_w & 65535) + (this.m_w >>> 16)) >>> 0;
    const result = ((this.m_z << 16) + this.m_w) >>> 0;
    return Math.min(1 - 1e-12, Math.max(1e-12, result / 4294967296));
  }
}

function generateLHSMatrix(N: number, nVars: number, rng: SimpleRandomGenerator): number[][] {
  const matrix: number[][] = [];
  for (let col = 0; col < nVars; col++) {
    const vec: number[] = [];
    for (let row = 0; row < N; row++) {
      const minVal = row / N;
      const maxVal = (row + 1) / N;
      vec.push(minVal + rng.random() * (maxVal - minVal));
    }
    for (let i = N - 1; i > 0; i--) {
      const j = Math.floor(rng.random() * (i + 1));
      const temp = vec[i];
      vec[i] = vec[j];
      vec[j] = temp;
    }
    matrix.push(vec);
  }
  return matrix;
}

/**
 * Reordena cada coluna estratificada da matriz LHS de acordo com os postos (ranks)
 * de uma matriz de scores dependentes (método Iman-Conover), preservando 100%
 * das marginais uniformes estratificadas LHS enquanto impõe a estrutura de cópula desejada.
 */
function rankReorderMatrix(lhsMatrix: number[][], scoreMatrix: number[][]): number[][] {
  const nVars = lhsMatrix.length;
  const N = lhsMatrix[0].length;
  const result: number[][] = [];

  for (let col = 0; col < nVars; col++) {
    const sortedLhs = [...lhsMatrix[col]].sort((a, b) => a - b);
    const indexedScores = scoreMatrix[col].map((val, idx) => ({ val, idx }));
    indexedScores.sort((a, b) => a.val - b.val);

    const reordered = new Array<number>(N);
    for (let r = 0; r < N; r++) {
      reordered[indexedScores[r].idx] = sortedLhs[r];
    }
    result.push(reordered);
  }

  return result;
}

function choleskyDecomposeWithRepair(matrix: number[][]): number[][] {
  const n = matrix.length;
  // Tenta Cholesky direto; se a matriz do usuário não for definida positiva, aplica encolhimento progressivo para identidade
  for (let shrink = 0; shrink <= 1.0; shrink += 0.05) {
    const cand = matrix.map((row, i) =>
      row.map((val, j) => (i === j ? 1.0 : val * (1 - shrink)))
    );
    const L = Array.from({ length: n }, () => Array<number>(n).fill(0));
    let ok = true;
    for (let i = 0; i < n && ok; i++) {
      for (let j = 0; j <= i && ok; j++) {
        let sum = 0;
        for (let k = 0; k < j; k++) sum += L[i][k] * L[j][k];
        if (i === j) {
          const diag = cand[i][i] - sum;
          if (diag <= 1e-6 || !Number.isFinite(diag)) {
            ok = false;
          } else {
            L[i][j] = Math.sqrt(diag);
          }
        } else {
          L[i][j] = (cand[i][j] - sum) / L[j][j];
        }
      }
    }
    if (ok) return L;
  }
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1.0 : 0.0)));
}

/**
 * Aplica estrutura de dependência via Cópula de Clayton (cauda inferior severa),
 * Cópula Gaussiana (Cholesky sobre correlações configuradas) ou Independente, via Iman-Conover.
 */
function applyDependenceCopula(
  lhsMatrix: number[][],
  copulaType: CopulaType,
  rng: SimpleRandomGenerator,
  corrMatrix?: number[][]
): number[][] {
  if (copulaType === 'independent') {
    return lhsMatrix;
  }

  const nVars = lhsMatrix.length; // 5: [0]GMD, [1]Boi, [2]Conc, [3]RC, [4]EGS
  const N = lhsMatrix[0].length;
  const scoreMatrix: number[][] = Array.from({ length: nVars }, () => new Array<number>(N));

  const corr = corrMatrix || [
    [1.0, 0.0, 0.0, 0.45, 0.35],
    [0.0, 1.0, -0.15, 0.0, 0.0],
    [0.0, -0.15, 1.0, 0.0, 0.0],
    [0.45, 0.0, 0.0, 1.0, 0.25],
    [0.35, 0.0, 0.0, 0.25, 1.0]
  ];

  if (copulaType === 'clayton') {
    // Bloco produtivo [0:GMD, 3:RC, 4:EGS] com dependência de cauda inferior proporcional às correlações
    const avgBioCorr = Math.max(0.15, Math.min(0.85, (Math.abs(corr[0][3]) + Math.abs(corr[0][4])) / 2));
    const theta = Math.max(0.5, (2 * avgBioCorr) / Math.max(0.15, 1 - avgBioCorr));
    const shape = 1.0 / theta;
    const rhoBoiConc = Math.max(-0.90, Math.min(0.90, corr[1][2] ?? -0.15));

    for (let i = 0; i < N; i++) {
      const vGamma = sampleGammaUnit(shape, rng);

      const uBio0 = Math.pow(1 - Math.log(lhsMatrix[0][i]) / vGamma, -1 / theta);
      const uBio3Raw = Math.pow(1 - Math.log(lhsMatrix[3][i]) / vGamma, -1 / theta);
      const uBio4Raw = Math.pow(1 - Math.log(lhsMatrix[4][i]) / vGamma, -1 / theta);
      const uBio3 = corr[0][3] >= 0 ? uBio3Raw : 1 - uBio3Raw;
      const uBio4 = 0.80 * (corr[0][4] >= 0 ? uBio4Raw : 1 - uBio4Raw) + 0.20 * rng.random();

      // Mercado: Boi(1) e Concentrado(2) respeitando exatamente a correlação configurada pelo usuário
      const zBoi = qNormal(lhsMatrix[1][i], 0, 1);
      const zConcInd = qNormal(lhsMatrix[2][i], 0, 1);
      const zConc = rhoBoiConc * zBoi + Math.sqrt(Math.max(0.01, 1 - rhoBoiConc * rhoBoiConc)) * zConcInd;

      scoreMatrix[0][i] = uBio0;
      scoreMatrix[1][i] = zBoi;
      scoreMatrix[2][i] = zConc;
      scoreMatrix[3][i] = uBio3;
      scoreMatrix[4][i] = uBio4;
    }

    return rankReorderMatrix(lhsMatrix, scoreMatrix);
  }

  // Cópula Gaussiana via Cholesky exata sobre a matriz 5x5 do usuário
  const L = choleskyDecomposeWithRepair(corr);

  for (let i = 0; i < N; i++) {
    const z: number[] = [];
    for (let j = 0; j < nVars; j++) {
      z.push(qNormal(lhsMatrix[j][i], 0, 1));
    }
    for (let j = 0; j < nVars; j++) {
      let sum = 0;
      for (let k = 0; k <= j; k++) {
        sum += L[j][k] * z[k];
      }
      scoreMatrix[j][i] = sum;
    }
  }

  return rankReorderMatrix(lhsMatrix, scoreMatrix);
}

function sampleGammaUnit(shape: number, rng: SimpleRandomGenerator): number {
  if (shape < 1) {
    const g = sampleGammaUnit(shape + 1, rng);
    return Math.max(1e-6, g * Math.pow(rng.random(), 1 / shape));
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (let iter = 0; iter < 100; iter++) {
    const u1 = rng.random();
    const u2 = rng.random();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const v = Math.pow(1 + c * z, 3);
    if (v > 0) {
      const u = rng.random();
      if (u < 1 - 0.0331 * Math.pow(z, 4) || Math.log(u) < 0.5 * z * z + d * (1 - v + Math.log(v))) {
        return Math.max(1e-6, d * v);
      }
    }
  }
  return Math.max(1e-6, shape);
}

function clampProb(u: number): number {
  if (!Number.isFinite(u)) return 0.5;
  return Math.max(1e-9, Math.min(1 - 1e-9, u));
}

function qNormalTruncated(u: number, mean: number, sd: number, minVal: number, maxVal: number): number {
  const safeU = clampProb(u);
  const safeSd = Math.max(1e-6, sd);
  const cDfMin = cdfNormal(minVal, mean, safeSd);
  const cDfMax = cdfNormal(maxVal, mean, safeSd);
  if (cDfMax - cDfMin <= 1e-9) {
    return Math.max(minVal, Math.min(maxVal, mean));
  }
  const scaledU = clampProb(cDfMin + safeU * (cDfMax - cDfMin));
  const val = qNormal(scaledU, mean, safeSd);
  return Math.max(minVal, Math.min(maxVal, val));
}

function cdfNormal(x: number, mean: number, sd: number): number {
  return 0.5 * (1 + errorFunction((x - mean) / (Math.max(1e-9, sd) * Math.sqrt(2))));
}

function errorFunction(x: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x);
  const t = 1.0 / (1.0 + p * absX);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX);

  return sign * y;
}

function qNormal(u: number, mean: number, sd: number): number {
  const p = clampProb(u);
  let x = 0;
  if (p < 0.5) {
    const t = Math.sqrt(-2.0 * Math.log(p));
    x = -(t - ((2.515517 + 0.802853 * t + 0.010328 * t * t) / (1.0 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t)));
  } else {
    const t = Math.sqrt(-2.0 * Math.log(1.0 - p));
    x = t - ((2.515517 + 0.802853 * t + 0.010328 * t * t) / (1.0 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t));
  }
  return mean + x * sd;
}

function qLaplace(u: number, mu: number, b: number): number {
  const p = clampProb(u);
  if (p < 0.5) {
    return mu + b * Math.log(2 * p);
  }
  return mu - b * Math.log(2 * (1 - p));
}

function qBeta(u: number, alpha: number, beta: number): number {
  const mean = alpha / (alpha + beta);
  const variance = (alpha * beta) / (Math.pow(alpha + beta, 2) * (alpha + beta + 1));
  const sd = Math.sqrt(variance);
  const normQ = qNormal(u, 0, 1);
  return Math.max(0.01, Math.min(0.99, mean + normQ * sd));
}

// ============================================================================
// PIPELINE DE CALIBRAÇÃO E CONCORDÂNCIA BLAND-ALTMAN (DADOS REAIS DE ABATE)
// ============================================================================

export function runModelCalibration(
  animaisAbatidos: {
    animalId: string;
    pesoCarcacaQuenteReal: number;
    egsRealMm: number;
    diasDeCocho: number;
  }[],
  animaisCadastrados: RTUAnimal[],
  inputs: SimulationInputs,
  contract: RTUContractRule
): RTUModelCalibration {
  let somaErroCarcaca = 0;
  let somaErroEgsQuadrado = 0;
  let somaVies = 0;
  let totalVinculado = 0;

  let multGmd = 1.0;
  let multEgs = 1.0;
  let multRendimento = 1.0;

  let totalRendimentoReal = 0;
  let totalRendimentoProjetado = 0;
  let totalGmdReal = 0;
  let totalGmdProjetado = 0;
  let totalEgsReal = 0;
  let totalEgsProjetado = 0;

  const safeTempoAlim = Math.max(1, inputs.tempoAlimentacao || 90);
  const fatorQuebra = Math.max(0.5, 1 - (inputs.quebraPesoTransportePerc || 0) / 100);

  const calibrationBase: RTUModelCalibration = {
    version: 'v_base',
    multiplierGmd: 1.0,
    multiplierEgs: 1.0,
    multiplierRendimento: 1.0,
    maeCarcaca: 0,
    rmseEgs: 0,
    biasGeral: 0,
    driftDetected: false
  };

  animaisAbatidos.forEach(abate => {
    const animal = animaisCadastrados.find(a => a.id === abate.animalId);
    if (!animal) return;

    totalVinculado++;
    const safeDiasCocho = Math.max(1, abate.diasDeCocho || safeTempoAlim);
    const trajetoria = projectAnimalGrowth(animal, inputs, contract, calibrationBase, safeDiasCocho, undefined, undefined, {
      useBayesianIndividual: false,
      useThermalStress: true
    });
    const pontoFinal = trajetoria.find(p => p.dia === safeDiasCocho) || trajetoria[trajetoria.length - 1];
    const safePesoFinal = Math.max(1, pontoFinal.peso);
    const safePesoChegada = safePesoFinal * fatorQuebra;

    const rcCorrente = Math.max(30, computeDynamicCarcassYield(safeDiasCocho, inputs, calibrationBase));
    // Rendimento real consistente com quebra de transporte
    const rendimentoReal = (abate.pesoCarcacaQuenteReal / safePesoChegada) * 100;

    totalRendimentoReal += rendimentoReal;
    totalRendimentoProjetado += rcCorrente;

    // GMD real consistente com quebra de transporte e rendimento
    const pesoVivoFazendaImpl = abate.pesoCarcacaQuenteReal / ((rcCorrente / 100) * fatorQuebra);
    const gmdReal = (pesoVivoFazendaImpl - animal.pesoEntrada) / safeDiasCocho;
    const gmdProj = (safePesoFinal - animal.pesoEntrada) / safeDiasCocho;

    totalGmdReal += Math.max(0.1, gmdReal);
    totalGmdProjetado += Math.max(0.1, gmdProj);

    totalEgsReal += Math.max(0.2, abate.egsRealMm);
    totalEgsProjetado += Math.max(0.2, pontoFinal.egs);

    const pesoCarcacaProjetado = safePesoChegada * (rcCorrente / 100);
    somaErroCarcaca += Math.abs(abate.pesoCarcacaQuenteReal - pesoCarcacaProjetado);
    somaErroEgsQuadrado += Math.pow(abate.egsRealMm - pontoFinal.egs, 2);
    somaVies += pesoCarcacaProjetado - abate.pesoCarcacaQuenteReal;
  });

  if (totalVinculado > 0) {
    const rawMultGmd = totalGmdProjetado > 0 ? Math.max(0.7, Math.min(1.3, totalGmdReal / totalGmdProjetado)) : 1.0;
    const rawMultRc = totalRendimentoProjetado > 0 ? Math.max(0.9, Math.min(1.1, totalRendimentoReal / totalRendimentoProjetado)) : 1.0;
    const rawMultEgs = totalEgsProjetado > 0 ? Math.max(0.75, Math.min(1.35, totalEgsReal / totalEgsProjetado)) : 1.0;

    // Suavização conservadora (regularização Ridge em torno de 1.0)
    multGmd = 0.65 * 1.0 + 0.35 * rawMultGmd;
    multRendimento = 0.75 * 1.0 + 0.25 * rawMultRc;
    multEgs = 0.65 * 1.0 + 0.35 * rawMultEgs;
  }

  const maeCarcaca = totalVinculado > 0 ? somaErroCarcaca / totalVinculado : 0;
  const rmseEgs = totalVinculado > 0 ? Math.sqrt(somaErroEgsQuadrado / totalVinculado) : 0;
  const biasGeral = totalVinculado > 0 ? somaVies / totalVinculado : 0;
  const driftDetected = totalVinculado > 0 && maeCarcaca > 12.0;

  return {
    version: totalVinculado > 0
      ? `Calibração Real (${totalVinculado} ani)`
      : 'Base NASEM 2016 (1.00x)',
    multiplierGmd: Math.round(multGmd * 100) / 100,
    multiplierEgs: Math.round(multEgs * 100) / 100,
    multiplierRendimento: Math.round(multRendimento * 100) / 100,
    maeCarcaca: Math.round(maeCarcaca * 10) / 10,
    rmseEgs: Math.round(rmseEgs * 100) / 100,
    biasGeral: Math.round(biasGeral * 10) / 10,
    driftDetected
  };
}

/**
 * Calcula métricas reais de concordância Bland-Altman (RTU/Modelo vs Frigorífico)
 * a partir dos animais efetivamente abatidos com romaneio cadastrado.
 */
export function computeBlandAltmanMetrics(
  animals: RTUAnimal[],
  inputs: SimulationInputs,
  contract: RTUContractRule
): BlandAltmanResult {
  const slaughtered = animals.filter(a => a.abateReal !== undefined);
  const baseCalib: RTUModelCalibration = {
    version: 'base',
    multiplierGmd: 1.0,
    multiplierEgs: 1.0,
    multiplierRendimento: 1.0,
    maeCarcaca: 0,
    rmseEgs: 0,
    biasGeral: 0,
    driftDetected: false
  };

  const points = slaughtered.map(a => {
    const real = a.abateReal!;
    const dof = Math.max(1, real.diasDeCocho || inputs.tempoAlimentacao || 90);
    const proj = projectAnimalGrowth(a, inputs, contract, baseCalib, dof, undefined, undefined, {
      useBayesianIndividual: false,
      useThermalStress: true
    });
    const pt = proj.find(p => p.dia === dof) || proj[proj.length - 1];
    const medidaRTU = pt ? pt.egs : (a.exames[a.exames.length - 1]?.egs ?? 3.5);
    const medidaFrig = getSlaughterEgsValue(real);

    return {
      animalId: a.id,
      media: Math.round(((medidaRTU + medidaFrig) / 2) * 100) / 100,
      diferenca: Math.round((medidaRTU - medidaFrig) * 100) / 100,
      medidaRTU: Math.round(medidaRTU * 100) / 100,
      medidaFrig: Math.round(medidaFrig * 100) / 100
    };
  });

  const n = points.length;
  if (n === 0) {
    return { points: [], meanBias: 0, sdDiff: 0, loaUpper: 0, loaLower: 0, sampleSize: 0 };
  }

  const meanBias = points.reduce((s, p) => s + p.diferenca, 0) / n;
  const variance =
    n > 1
      ? points.reduce((s, p) => s + Math.pow(p.diferenca - meanBias, 2), 0) / (n - 1)
      : 0;
  const sdDiff = Math.sqrt(variance);

  return {
    points,
    meanBias: Math.round(meanBias * 100) / 100,
    sdDiff: Math.round(sdDiff * 100) / 100,
    loaUpper: Math.round((meanBias + 1.96 * sdDiff) * 100) / 100,
    loaLower: Math.round((meanBias - 1.96 * sdDiff) * 100) / 100,
    sampleSize: n
  };
}
