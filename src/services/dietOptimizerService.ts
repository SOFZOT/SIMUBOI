import solverPkg from 'javascript-lp-solver';
const solver = (solverPkg as any).default || solverPkg;
import { Ingredient, DietRequirements, DietOptimizationResult, DietAnimalProfile } from '../types';

export const DEFAULT_INGREDIENTS: Ingredient[] = [
  { id: '1', name: 'Milho Grão', type: 'concentrado', price: 1.12, pb: 9, ndt: 88, fdn: 12, ms: 88, ca: 0.03, p: 0.28, mg: 0.12, k: 0.40, na: 0.02, s: 0.12, vitA: 0, vitE: 20, ee: 4.0, pdr: 42, maxIncl: 85, selected: true, ch4Potential: 12.5 },
  { id: '2', name: 'Farelo de Soja', type: 'concentrado', price: 2.02, pb: 46, ndt: 80, fdn: 15, ms: 89, ca: 0.30, p: 0.65, mg: 0.30, k: 2.20, na: 0.02, s: 0.40, vitA: 0, vitE: 5, ee: 1.5, pdr: 65, maxIncl: 30, selected: true, ch4Potential: 14.0 },
  { id: '3', name: 'Silagem de Milho', type: 'volumoso', price: 0.38, pb: 7, ndt: 65, fdn: 45, ms: 33, ca: 0.25, p: 0.20, mg: 0.20, k: 1.20, na: 0.01, s: 0.10, vitA: 15000, vitE: 30, ee: 3.0, pdr: 70, selected: true, ch4Potential: 21.0 },
  { id: '4', name: 'Caroço de Algodão', type: 'concentrado', price: 0.95, pb: 22, ndt: 90, fdn: 44, ms: 90, ca: 0.16, p: 0.60, mg: 0.40, k: 1.20, na: 0.02, s: 0.25, vitA: 0, vitE: 40, ee: 18.0, pdr: 70, maxIncl: 15, selected: true, ch4Potential: 9.5 },
  { id: '5', name: 'Ureia', type: 'mineral', price: 3.25, pb: 280, ndt: 0, fdn: 0, ms: 99, ca: 0, p: 0, mg: 0, k: 0, na: 0, s: 0, vitA: 0, vitE: 0, ee: 0, pdr: 100, isUrea: true, maxIncl: 1.5, selected: true, ch4Potential: 0 },
  { id: '6', name: 'Núcleo Mineral', type: 'mineral', price: 4.60, pb: 0, ndt: 0, fdn: 0, ms: 95, ca: 18, p: 6, mg: 2.5, k: 0.5, na: 10, s: 2, vitA: 200000, vitE: 500, ee: 0, pdr: 0, minIncl: 3, maxIncl: 5, selected: true, ch4Potential: 0 },
  { id: '7', name: 'Polpa Cítrica', type: 'concentrado', price: 0.98, pb: 7, ndt: 78, fdn: 21, ms: 88, ca: 1.8, p: 0.12, mg: 0.15, k: 1.10, na: 0.05, s: 0.10, vitA: 0, vitE: 0, ee: 2.0, pdr: 60, maxIncl: 30, selected: true, ch4Potential: 16.0 },
  { id: '8', name: 'Farelo de Trigo', type: 'concentrado', price: 1.0, pb: 17, ndt: 71, fdn: 40, ms: 88, ca: 0.14, p: 1.0, mg: 0.50, k: 1.50, na: 0.05, s: 0.25, vitA: 0, vitE: 10, ee: 4.0, pdr: 75, maxIncl: 25, selected: true, ch4Potential: 15.5 },
  { id: '9', name: 'Sorgo Grão', type: 'concentrado', price: 1.0, pb: 10, ndt: 82, fdn: 12, ms: 88, ca: 0.04, p: 0.30, mg: 0.15, k: 0.45, na: 0.02, s: 0.15, vitA: 0, vitE: 15, ee: 3.0, pdr: 45, maxIncl: 60, selected: true, ch4Potential: 13.0 },
  { id: '10', name: 'Casca de Soja', type: 'concentrado', price: 1.05, pb: 12, ndt: 75, fdn: 60, ms: 90, ca: 0.50, p: 0.20, mg: 0.25, k: 1.50, na: 0.02, s: 0.15, vitA: 0, vitE: 0, ee: 2.0, pdr: 55, maxIncl: 40, selected: true, ch4Potential: 15.0 },
  { id: '11', name: 'Farelo de Algodão 38', type: 'concentrado', price: 2.0, pb: 38, ndt: 72, fdn: 28, ms: 91, ca: 0.20, p: 1.10, mg: 0.60, k: 1.50, na: 0.03, s: 0.45, vitA: 0, vitE: 10, ee: 1.8, pdr: 60, maxIncl: 25, selected: true, ch4Potential: 14.5 },
  { id: '12', name: 'Feno de Tifton', type: 'volumoso', price: 0.58, pb: 12, ndt: 58, fdn: 70, ms: 85, ca: 0.40, p: 0.25, mg: 0.20, k: 1.80, na: 0.05, s: 0.20, vitA: 20000, vitE: 40, ee: 2.0, pdr: 75, selected: true, ch4Potential: 22.0 },
  { id: '13', name: 'DDG (Grão de Destilaria)', type: 'concentrado', price: 1.5, pb: 30, ndt: 85, fdn: 35, ms: 90, ca: 0.10, p: 0.80, mg: 0.30, k: 1.10, na: 0.20, s: 0.40, vitA: 0, vitE: 20, ee: 10.0, pdr: 45, maxIncl: 30, selected: true, ch4Potential: 13.5 },
  { id: '14', name: 'Silagem de Capim', type: 'volumoso', price: 0.25, pb: 8, ndt: 52, fdn: 65, ms: 28, ca: 0.35, p: 0.18, mg: 0.18, k: 1.50, na: 0.02, s: 0.15, vitA: 10000, vitE: 20, ee: 2.5, pdr: 75, selected: true, ch4Potential: 23.0 },
  { id: '15', name: 'Farelo de Milho (Refaz)', type: 'concentrado', price: 1.1, pb: 10, ndt: 80, fdn: 25, ms: 88, ca: 0.05, p: 0.35, mg: 0.15, k: 0.50, na: 0.02, s: 0.15, vitA: 0, vitE: 10, ee: 4.5, pdr: 50, selected: true, ch4Potential: 14.0 },
  { id: '16', name: 'Calcário Calcítico', type: 'mineral', price: 0.45, pb: 0, ndt: 0, fdn: 0, ms: 99, ca: 38, p: 0, mg: 0, k: 0, na: 0, s: 0, vitA: 0, vitE: 0, ee: 0, pdr: 0, selected: true, ch4Potential: 0 },
  { id: '17', name: 'Fosfato Bicálcico', type: 'mineral', price: 3.85, pb: 0, ndt: 0, fdn: 0, ms: 98, ca: 24, p: 18, mg: 0, k: 0, na: 0, s: 0, vitA: 0, vitE: 0, ee: 0, pdr: 0, selected: true, ch4Potential: 0 },
  { id: '18', name: 'Cana-de-açúcar', type: 'volumoso', price: 0.15, pb: 3, ndt: 62, fdn: 48, ms: 25, ca: 0.15, p: 0.08, mg: 0.10, k: 0.80, na: 0.01, s: 0.05, vitA: 0, vitE: 0, ee: 1.5, pdr: 60, selected: false, ch4Potential: 20.0 },
  { id: '19', name: 'Silagem de Sorgo', type: 'volumoso', price: 0.30, pb: 8, ndt: 60, fdn: 52, ms: 30, ca: 0.30, p: 0.22, mg: 0.18, k: 1.10, na: 0.02, s: 0.12, vitA: 8000, vitE: 15, ee: 2.8, pdr: 65, selected: false, ch4Potential: 22.0 },
  { id: '20', name: 'Farelo de Amendoim', type: 'concentrado', price: 2.2, pb: 48, ndt: 82, fdn: 18, ms: 90, ca: 0.25, p: 0.60, mg: 0.35, k: 1.40, na: 0.03, s: 0.30, vitA: 0, vitE: 5, ee: 1.8, pdr: 70, selected: false, ch4Potential: 14.5 },
  { id: '21', name: 'Casca de Algodão', type: 'volumoso', price: 0.8, pb: 4, ndt: 42, fdn: 85, ms: 90, ca: 0.20, p: 0.10, mg: 0.15, k: 0.80, na: 0.02, s: 0.10, vitA: 0, vitE: 0, ee: 1.5, pdr: 50, selected: false, ch4Potential: 23.5 },
  { id: '22', name: 'Monensina Sódica', type: 'aditivo', price: 45.0, pb: 0, ndt: 0, fdn: 0, ms: 95, ca: 0, p: 0, mg: 0, k: 0, na: 0, s: 0, vitA: 0, vitE: 0, ee: 0, pdr: 0, maxIncl: 0.03, selected: false, ch4Potential: 0 },
  { id: '23', name: 'Virginiamicina', type: 'aditivo', price: 85.0, pb: 0, ndt: 0, fdn: 0, ms: 95, ca: 0, p: 0, mg: 0, k: 0, na: 0, s: 0, vitA: 0, vitE: 0, ee: 0, pdr: 0, maxIncl: 0.02, selected: false, ch4Potential: 0 },
  { id: '24', name: 'Probiótico', type: 'aditivo', price: 25.0, pb: 0, ndt: 0, fdn: 0, ms: 95, ca: 0, p: 0, mg: 0, k: 0, na: 0, s: 0, vitA: 0, vitE: 0, ee: 0, pdr: 0, maxIncl: 0.1, selected: false, ch4Potential: 0 },
];

const ME_PER_PCT_NDT = 0.04409 * 0.82; // 0.0361538 Mcal ME / kg DM per % NDT (NASEM 2016)

function dietNetEnergyFromME(meMcalKg: number): { nemDiet: number; negDiet: number } {
  const me = Math.max(1.5, Math.min(3.5, meMcalKg));
  const nemDiet = 1.37 * me - 0.138 * Math.pow(me, 2) + 0.0105 * Math.pow(me, 3) - 1.12;
  const negDiet = 1.42 * me - 0.174 * Math.pow(me, 2) + 0.0122 * Math.pow(me, 3) - 1.65;
  return { nemDiet, negDiet };
}

function solveRequiredNdt(nemReq: number, negReq: number, dmi: number): number {
  let low = 1.5;
  let high = 3.5;

  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    const { nemDiet, negDiet } = dietNetEnergyFromME(mid);
    const dmiM = nemDiet > 0 ? nemReq / nemDiet : dmi;
    const dmiG = Math.max(0, dmi - dmiM);
    const negAvail = dmiG * Math.max(0, negDiet);
    if (negAvail >= negReq) {
      high = mid;
    } else {
      low = mid;
    }
  }

  const requiredME = (low + high) / 2;
  return requiredME / ME_PER_PCT_NDT;
}

export function calculateRequirements(profile: DietAnimalProfile): DietRequirements {
  const rawWeight = Number.isFinite(profile.weight) ? profile.weight : 350;
  const rawFinalWeight = Number.isFinite(profile.finalWeight) ? profile.finalWeight : 550;
  const safeWeight = Math.max(50, rawWeight);
  const safeFinalWeight = Math.max(50, rawFinalWeight);
  const rawAdg = profile.adg ?? profile.gmd;
  const safeAdg = Math.max(0.1, Number.isFinite(rawAdg) ? rawAdg : 1.4);

  const BW = (safeWeight + safeFinalWeight) / 2;

  // NRC/NASEM 2016 (BCNRM 2016) Equations
  const SBW = BW * 0.96;
  const EBG = Math.max(0.05, safeAdg * 0.951);

  // DMI Prediction for finishing cattle (NASEM 2016 Table 10-1)
  let DMI = profile.sex === 'femea'
    ? 3.184 + 0.01536 * SBW
    : 3.83 + 0.0143 * SBW;

  if (profile.frameSize === 'pequeno') DMI *= 0.95;
  if (profile.frameSize === 'grande') DMI *= 1.05;
  DMI = Math.max(1.0, DMI);

  // NEm Requirement (Base 0.077 * SBW^0.75)
  const raceMultiplier = profile.raca === 'zebuino' ? 0.90 : 1.0;
  const sexMultiplier = profile.sex === 'inteiro' ? 1.15 : 1.0;
  const NEm = 0.077 * Math.pow(SBW, 0.75) * raceMultiplier * sexMultiplier;

  // NEg Requirement (Garrett / NASEM 2016)
  const SRW = 478;
  const FBW = Math.max(200, safeFinalWeight);
  const EQSBW = Math.max(50, SBW * (SRW / FBW));
  const NEg = 0.0635 * Math.pow(EQSBW, 0.75) * Math.pow(EBG, 1.097);

  // NASEM 2016 Metabolizable Protein & Crude Protein
  const MPm = 4.1 * Math.pow(SBW, 0.75);
  const NPg = Math.max(0, EBG * (268 - 29.4 * (NEg / EBG)));
  const kGain = 0.492;
  const MPtotal = MPm + NPg / kGain;
  const CP = MPtotal / 0.67;

  // Mineral requirements NASEM 2016 (net Ca and P)
  const CaReq = 0.0154 * SBW + 0.071 * NPg;
  const PReq = 0.016 * SBW + 0.039 * NPg;

  // Solve exact dietary NDT (%) consistent with Garrett & Lofgreen (predictGMD)
  const ndtNeeded = solveRequiredNdt(NEm, NEg, DMI);

  return {
    pbMin: Math.max(9, (CP / 1000 / DMI) * 100),
    ndtMin: Math.max(60, Math.min(85, ndtNeeded)),
    fdnMin: 15,
    fdnMax: 30,
    caMin: (CaReq / 1000 / DMI / 0.5) * 100, // Efficiency ~50%
    pMin: (PReq / 1000 / DMI / 0.7) * 100,  // Efficiency ~70%
    eeMax: 7,
    pdrMin: 60,
    pdrMax: 78,
    ureaMax: 1.0,
    caPRatioMin: 1.5,
    caPRatioMax: 2.5,
    cms: DMI,
    forageMin: 15,
    forageMax: 45,
    optimizationGoal: 'cost',
  };
}

function predictGMD(nutritionalProfile: { ndt: number; pb: number }, profile: DietAnimalProfile, cms: number): number {
  const safeWeight = Math.max(50, Number.isFinite(profile.weight) ? profile.weight : 350);
  const safeFinalWeight = Math.max(50, Number.isFinite(profile.finalWeight) ? profile.finalWeight : 550);
  const BW = (safeWeight + safeFinalWeight) / 2;
  const NDT = Math.max(0, Number.isFinite(nutritionalProfile.ndt) ? nutritionalProfile.ndt : 65);
  const safeCms = Math.max(0, Number.isFinite(cms) ? cms : 0);

  const ME = ME_PER_PCT_NDT * NDT;
  const SBW = BW * 0.96;

  const raceMultiplier = profile.raca === 'zebuino' ? 0.90 : 1.0;
  const sexMultiplier = profile.sex === 'inteiro' ? 1.15 : 1.0;
  const NEm_req = 0.077 * Math.pow(SBW, 0.75) * raceMultiplier * sexMultiplier;

  const { nemDiet, negDiet } = dietNetEnergyFromME(ME);

  const DMI_m = nemDiet > 0 ? NEm_req / nemDiet : safeCms;
  const DMI_g = Math.max(0, safeCms - DMI_m);
  const NEg_available = Math.max(0, DMI_g * Math.max(0, negDiet));

  const SRW = 478;
  const FBW = Math.max(200, safeFinalWeight);
  const EQSBW = Math.max(50, SBW * (SRW / FBW));

  const EBG = Math.pow(NEg_available / (0.0635 * Math.pow(EQSBW, 0.75)), 1 / 1.097);
  const ADG = EBG / 0.951;

  return Number.isFinite(ADG) ? ADG : 0;
}

function getDefaultCh4Potential(ing: Ingredient): number {
  if (Number.isFinite(ing.ch4Potential)) return ing.ch4Potential as number;
  if (ing.type === 'volumoso') return 21.0;
  if (ing.type === 'concentrado') return 14.0;
  return 0;
}

function diagnoseInfeasibility(ingredients: Ingredient[], requirements: DietRequirements): string[] {
  const reasons: string[] = [];
  if (ingredients.length === 0) {
    reasons.push('Nenhum insumo selecionado para formular a dieta.');
    return reasons;
  }

  const forageMin = requirements.forageMin ?? 0;
  const forageMax = requirements.forageMax ?? 100;

  let minSum = 0;
  let maxSum = 0;
  let forageMinSum = 0;
  let forageMaxSum = 0;
  let nonForageMinSum = 0;
  let hasForage = false;
  let maxFdnPossible = 0;
  let minFdnPossible = 100;

  ingredients.forEach((ing) => {
    const minI = Number.isFinite(ing.minIncl) ? Math.max(0, ing.minIncl as number) : 0;
    const maxI = Number.isFinite(ing.maxIncl) ? Math.min(100, ing.maxIncl as number) : 100;
    if (minI > maxI) {
      reasons.push(`"${ing.name}": inclusão mínima (${minI}%) maior que a máxima (${maxI}%).`);
    }
    minSum += minI;
    maxSum += maxI;
    if (ing.type === 'volumoso') {
      hasForage = true;
      forageMinSum += minI;
      forageMaxSum += maxI;
    } else {
      nonForageMinSum += minI;
    }
    maxFdnPossible = Math.max(maxFdnPossible, Number.isFinite(ing.fdn) ? ing.fdn : 0);
    minFdnPossible = Math.min(minFdnPossible, Number.isFinite(ing.fdn) ? ing.fdn : 0);
  });

  if (minSum > 100.01) {
    reasons.push(`Soma das inclusões mínimas dos insumos (${minSum.toFixed(1)}%) ultrapassa 100%.`);
  }
  if (maxSum < 99.99) {
    reasons.push(`Soma das inclusões máximas (${maxSum.toFixed(1)}%) é menor que 100%.`);
  }
  if (forageMin > 0 && !hasForage) {
    reasons.push(`Nenhum volumoso selecionado para atender o mínimo de ${forageMin}% de volumoso.`);
  }
  if (hasForage && forageMaxSum < forageMin - 0.01) {
    reasons.push(`Inclusão máxima somada dos volumosos (${forageMaxSum.toFixed(1)}%) é menor que o mínimo exigido (${forageMin}%).`);
  }
  if (forageMinSum > forageMax + 0.01) {
    reasons.push(`Inclusão mínima somada dos volumosos (${forageMinSum.toFixed(1)}%) ultrapassa o limite máximo (${forageMax}%).`);
  }
  if (nonForageMinSum > 100 - forageMin + 0.01) {
    reasons.push(`Inclusão mínima de concentrados/minerais (${nonForageMinSum.toFixed(1)}%) conflita com o mínimo de volumoso (${forageMin}%).`);
  }
  if (maxFdnPossible < (requirements.fdnMin || 15)) {
    reasons.push(`Nenhum insumo possui FDN suficiente para atingir o mínimo de ${requirements.fdnMin}% FDN.`);
  }
  if (minFdnPossible > (requirements.fdnMax || 30)) {
    reasons.push(`Todos os insumos selecionados têm FDN acima do teto de ${requirements.fdnMax}% FDN.`);
  }
  const hasHighPdrSource = ingredients.some((ing) => {
    const pb = Number.isFinite(ing.pb) ? ing.pb : 0;
    const pdr = Number.isFinite(ing.pdr) ? (ing.pdr as number) : 0;
    const ndt = Number.isFinite(ing.ndt) ? ing.ndt : 0;
    return (pdr * (pb / 100)) >= 0.10 * ndt && pb > 0;
  });
  if (!hasHighPdrSource) {
    reasons.push('Nenhum insumo selecionado fornece PDR suficiente em relação ao NDT. Habilite uma fonte proteica ou ureia (ex.: Farelo de Soja, Caroço de Algodão ou Ureia).');
  }
  const maxCaPossible = Math.max(...ingredients.map((i) => (Number.isFinite(i.ca) ? i.ca : 0)));
  if (maxCaPossible < (requirements.caMin || 0)) {
    reasons.push(`Nenhum insumo atinge o mínimo de cálcio (${(requirements.caMin || 0).toFixed(2)}% Ca). Habilite Núcleo Mineral ou Calcário Calcítico.`);
  }
  if (reasons.length === 0) {
    reasons.push('As restrições simultâneas de fibra (FDN), relação Ca:P, PDR:PB, ureia ou limites de inclusão não possuem solução viável com os insumos marcados. Tente habilitar um mineral/volumoso ou flexibilizar os limites.');
  }
  return reasons;
}

export function optimizeDiet(
  ingredients: Ingredient[],
  requirements: DietRequirements,
  profile: DietAnimalProfile
): DietOptimizationResult {
  const selectedIngredients = ingredients.filter((ing) => ing.selected);
  const goal: 'cost' | 'gmd' | 'eco' = currentRequirements_goal(requirements.optimizationGoal);
  const currentRequirements: DietRequirements = { ...requirements, optimizationGoal: goal };
  const baselineNdtMin = Math.max(0, currentRequirements.ndtMin || 60);
  const isGmdGoal = goal === 'gmd';
  const isEcoGoal = goal === 'eco';
  const targetGmd = Math.max(0.1, Number.isFinite(profile.gmd) ? profile.gmd : 1.4);

  let lastResult: DietOptimizationResult | null = null;
  let iterations = 0;
  const MAX_ITERATIONS = isGmdGoal ? 2 : 5;
  const CONVERGENCE_THRESHOLD = 0.01;

  while (iterations < MAX_ITERATIONS) {
    const forageMin = Math.max(0, Math.min(100, currentRequirements.forageMin ?? 0));
    const forageMax = Math.max(forageMin, Math.min(100, currentRequirements.forageMax ?? 100));
    const caMin = Math.max(0, currentRequirements.caMin || 0);
    const pMin = Math.max(0, currentRequirements.pMin || 0);
    // NASEM 2016 practical upper mineral bounds prevent inert rock/mineral dilution in LP
    const caMax = Math.max(1.5, caMin * 1.2);
    const pMax = Math.max(0.75, pMin * 1.2);

    const model: any = {
      optimize: 'objective',
      opType: 'min',
      constraints: {
        total: { equal: 100 },
        pb: { min: 0 },
        ndt: { min: 0 },
        fdn: {
          min: (currentRequirements.fdnMin ?? 15) * 100,
          max: (currentRequirements.fdnMax ?? 30) * 100,
        },
        ca: { min: caMin * 100, max: caMax * 100 },
        p: { min: pMin * 100, max: pMax * 100 },
        ee: { max: (currentRequirements.eeMax ?? 7) * 100 },
        urea: { max: (currentRequirements.ureaMax ?? 1) * 100 },
        pdrMinConstraint: { min: 0 },
        pdrMaxConstraint: { min: 0 },
        caPRatioMinConstraint: { min: 0 },
        caPRatioMaxConstraint: { min: 0 },
        pdrNdtRatioMinConstraint: { min: 0 },
        forageConstraint: { min: forageMin, max: forageMax },
      },
      variables: {},
    };

    const safetyFactor = 1.01;
    const pbPenalty = 10000;
    const ndtPenalty = 50000;

    model.variables.slack_pb = {
      objective: pbPenalty,
      pb: 100,
    };
    model.variables.slack_ndt = {
      objective: ndtPenalty,
      ndt: 100,
    };

    model.constraints.pb = {
      min: Math.max(0, currentRequirements.pbMin || 9) * 100 * (isGmdGoal || isEcoGoal ? 1 : safetyFactor),
    };
    model.constraints.ndt = {
      min: Math.max(0, currentRequirements.ndtMin || 60) * 100,
    };

    const keyToIngredient = new Map<string, Ingredient>();

    selectedIngredients.forEach((ing, idx) => {
      const safeMs = Math.max(1, Math.min(100, Number.isFinite(ing.ms) ? ing.ms : 88));
      const safePrice = Math.max(0, Number.isFinite(ing.price) ? ing.price : 0);
      const safePb = Math.max(0, Number.isFinite(ing.pb) ? ing.pb : 0);
      const safeNdt = Math.max(0, Number.isFinite(ing.ndt) ? ing.ndt : 0);
      const safeFdn = Math.max(0, Number.isFinite(ing.fdn) ? ing.fdn : 0);
      const safeCa = Math.max(0, Number.isFinite(ing.ca) ? ing.ca : 0);
      const safeP = Math.max(0, Number.isFinite(ing.p) ? ing.p : 0);
      const safeEe = Math.max(0, Number.isFinite(ing.ee) ? (ing.ee as number) : 0);
      const safePdr = Math.max(0, Math.min(100, Number.isFinite(ing.pdr) ? (ing.pdr as number) : 0));

      const priceMS = safePrice / (safeMs / 100);
      let objectiveValue = priceMS;

      if (isGmdGoal) {
        // Maximize dietary energy density (NDT -> NEg -> GMD), with tiny cost tie-breaker
        objectiveValue = -safeNdt + 0.001 * priceMS;
      } else if (isEcoGoal) {
        // Eco-ótima: minimize enteric CH4 + excess N (PB) + P/Ca excretion with moderate cost weight
        objectiveValue = getDefaultCh4Potential(ing) + 0.30 * safePb + 2.0 * safeP + 1.0 * safeCa + 0.50 * priceMS;
      }

      const pdrDM = safePdr * (safePb / 100);
      const varKey = `ing_${idx}`;
      keyToIngredient.set(varKey, ing);

      model.variables[varKey] = {
        objective: objectiveValue,
        total: 1,
        pb: safePb,
        ndt: safeNdt,
        fdn: safeFdn,
        ca: safeCa,
        p: safeP,
        ee: safeEe,
        urea: ing.isUrea ? 100 : 0,
        pdrMinConstraint: safePb * (safePdr - (currentRequirements.pdrMin ?? 60)),
        pdrMaxConstraint: safePb * ((currentRequirements.pdrMax ?? 78) - safePdr),
        caPRatioMinConstraint: safeCa - (currentRequirements.caPRatioMin ?? 1.5) * safeP,
        caPRatioMaxConstraint: (currentRequirements.caPRatioMax ?? 2.5) * safeP - safeCa,
        pdrNdtRatioMinConstraint: pdrDM - 0.10 * safeNdt,
        forageConstraint: ing.type === 'volumoso' ? 1 : 0,
      };

      if (Number.isFinite(ing.minIncl) && (ing.minIncl as number) > 0) {
        const minKey = `min_${varKey}`;
        model.constraints[minKey] = { min: ing.minIncl };
        model.variables[varKey][minKey] = 1;
      }
      if (Number.isFinite(ing.maxIncl) && (ing.maxIncl as number) < 100) {
        const maxKey = `max_${varKey}`;
        model.constraints[maxKey] = { max: Math.max(0, ing.maxIncl as number) };
        model.variables[varKey][maxKey] = 1;
      }
    });

    const solution = solver.Solve(model) as any;

    if (!solution || !solution.feasible) {
      return {
        feasible: false,
        ingredients: [],
        totalCost: 0,
        totalCostMN: 0,
        foragePercentage: 0,
        concentratePercentage: 0,
        cmsPercentageBW: 0,
        forageIntakeMN: 0,
        concentrateIntakeMN: 0,
        forageCostMN: 0,
        concentrateCostMN: 0,
        forageCostPerKgMN: 0,
        concentrateCostPerKgMN: 0,
        forageCostPerKgMS: 0,
        concentrateCostPerKgMS: 0,
        predictedGmd: 0,
        feedConversion: 0,
        waterIntake: 0,
        optimizationGoal: goal,
        alerts: diagnoseInfeasibility(selectedIngredients, currentRequirements),
        nutritionalProfile: { pb: 0, ndt: 0, fdn: 0, ee: 0, pdr: 0, ca: 0, p: 0, mg: 0, k: 0, na: 0, s: 0, vitA: 0, vitE: 0 },
      };
    }

    // Map varKey percentages back to ingredient names
    const mappedResult: Record<string, number> = {
      slack_pb: solution.slack_pb || 0,
      slack_ndt: solution.slack_ndt || 0,
    };
    keyToIngredient.forEach((ing, varKey) => {
      const val = solution[varKey] || 0;
      if (val > 1e-6) {
        mappedResult[ing.name] = (mappedResult[ing.name] || 0) + val;
      }
    });

    const result = processSolution(mappedResult, selectedIngredients, currentRequirements, profile);

    if (isGmdGoal) {
      // Pass 2: if maximized GMD exceeds initial profile GMD, update PB/Ca/P requirements for the higher tissue gain
      if (iterations === 0 && result.predictedGmd > targetGmd + 0.05) {
        const gainedReqs = calculateRequirements({ ...profile, gmd: result.predictedGmd, adg: result.predictedGmd });
        if (
          gainedReqs.pbMin > currentRequirements.pbMin + 0.05 ||
          gainedReqs.caMin > currentRequirements.caMin + 0.01 ||
          gainedReqs.pMin > currentRequirements.pMin + 0.01
        ) {
          currentRequirements.pbMin = Math.max(currentRequirements.pbMin, gainedReqs.pbMin);
          currentRequirements.caMin = Math.max(currentRequirements.caMin, gainedReqs.caMin);
          currentRequirements.pMin = Math.max(currentRequirements.pMin, gainedReqs.pMin);
          lastResult = result;
          iterations++;
          continue;
        }
      }
      return result;
    }

    if (lastResult && Math.abs(result.predictedGmd - lastResult.predictedGmd) < CONVERGENCE_THRESHOLD) {
      return result;
    }

    // If diet meets or exceeds target GMD (e.g. eco or high-concentrate cost) or NDT already hit slack, no adjustment needed
    if (result.predictedGmd >= targetGmd - 0.03 || (solution.slack_ndt || 0) > 1e-3) {
      return result;
    }

    const ndtAdjustment = (targetGmd - result.predictedGmd) * 5;
    currentRequirements.ndtMin = Math.max(baselineNdtMin, Math.min(85, currentRequirements.ndtMin + ndtAdjustment));

    lastResult = result;
    iterations++;
  }

  return lastResult!;
}

function currentRequirements_goal(goal?: 'cost' | 'gmd' | 'eco'): 'cost' | 'gmd' | 'eco' {
  if (goal === 'gmd' || goal === 'eco') return goal;
  return 'cost';
}

function processSolution(
  result: any,
  ingredients: Ingredient[],
  requirements: DietRequirements,
  profile: DietAnimalProfile
): DietOptimizationResult {
  const rawPercentages = ingredients
    .map((ing) => {
      const percentage = Number(result[ing.name]) || 0;
      return { ing, percentage };
    })
    .filter((item) => item.percentage > 1e-4);

  const sumPct = rawPercentages.reduce((s, item) => s + item.percentage, 0);
  const normFactor = sumPct > 0 ? 100 / sumPct : 1;

  const optimizedIngredients = rawPercentages.map(({ ing, percentage }) => {
    const normalizedPct = percentage * normFactor;
    const safeMs = Math.max(1, Math.min(100, Number.isFinite(ing.ms) ? ing.ms : 88));
    const safePrice = Math.max(0, Number.isFinite(ing.price) ? ing.price : 0);
    const priceMS = safePrice / (safeMs / 100);
    return {
      name: ing.name,
      percentage: normalizedPct,
      costContribution: (normalizedPct / 100) * priceMS,
    };
  });

  let actualPb = 0;
  let actualNdt = 0;
  let actualFdn = 0;
  let actualEe = 0;
  let actualPdr = 0;
  let actualCa = 0;
  let actualP = 0;
  let actualMg = 0;
  let actualK = 0;
  let actualNa = 0;
  let actualS = 0;
  let actualVitA = 0;
  let actualVitE = 0;
  let totalMNWeight = 0;
  let totalUrea = 0;

  let foragePercentage = 0;
  let concentratePercentage = 0;
  let forageIntakeMN = 0;
  let concentrateIntakeMN = 0;
  let forageCostMN = 0;
  let concentrateCostMN = 0;
  let forageCostMS = 0;
  let concentrateCostMS = 0;

  const cms = Math.max(0, Number.isFinite(requirements.cms) ? (requirements.cms as number) : 0);
  const safeWeight = Math.max(50, Number.isFinite(profile.weight) ? profile.weight : 350);
  const safeFinalWeight = Math.max(50, Number.isFinite(profile.finalWeight) ? profile.finalWeight : 550);
  const BW = (safeWeight + safeFinalWeight) / 2;

  optimizedIngredients.forEach((optIng) => {
    const ing = ingredients.find((i) => i.name === optIng.name);
    if (!ing) return;

    const safeMs = Math.max(1, Math.min(100, Number.isFinite(ing.ms) ? ing.ms : 88));
    const safePrice = Math.max(0, Number.isFinite(ing.price) ? ing.price : 0);
    const intakeDM = (optIng.percentage / 100) * cms;
    const intakeNM = intakeDM / (safeMs / 100);
    const costNM = intakeNM * safePrice;

    actualPb += (optIng.percentage / 100) * (Number.isFinite(ing.pb) ? ing.pb : 0);
    actualNdt += (optIng.percentage / 100) * (Number.isFinite(ing.ndt) ? ing.ndt : 0);
    actualFdn += (optIng.percentage / 100) * (Number.isFinite(ing.fdn) ? ing.fdn : 0);
    actualEe += (optIng.percentage / 100) * (Number.isFinite(ing.ee) ? (ing.ee as number) : 0);
    actualPdr += (optIng.percentage / 100) * (Number.isFinite(ing.pdr) ? (ing.pdr as number) : 0) * ((Number.isFinite(ing.pb) ? ing.pb : 0) / 100);
    actualCa += (optIng.percentage / 100) * (Number.isFinite(ing.ca) ? ing.ca : 0);
    actualP += (optIng.percentage / 100) * (Number.isFinite(ing.p) ? ing.p : 0);
    actualMg += (optIng.percentage / 100) * (Number.isFinite(ing.mg) ? (ing.mg as number) : 0);
    actualK += (optIng.percentage / 100) * (Number.isFinite(ing.k) ? (ing.k as number) : 0);
    actualNa += (optIng.percentage / 100) * (Number.isFinite(ing.na) ? (ing.na as number) : 0);
    actualS += (optIng.percentage / 100) * (Number.isFinite(ing.s) ? (ing.s as number) : 0);
    actualVitA += (optIng.percentage / 100) * (Number.isFinite(ing.vitA) ? (ing.vitA as number) : 0);
    actualVitE += (optIng.percentage / 100) * (Number.isFinite(ing.vitE) ? (ing.vitE as number) : 0);
    totalMNWeight += optIng.percentage / safeMs;
    if (ing.isUrea) totalUrea += optIng.percentage;

    if (ing.type === 'volumoso') {
      foragePercentage += optIng.percentage;
      forageIntakeMN += intakeNM;
      forageCostMN += costNM;
      forageCostMS += optIng.costContribution;
    } else {
      concentratePercentage += optIng.percentage;
      concentrateIntakeMN += intakeNM;
      concentrateCostMN += costNM;
      concentrateCostMS += optIng.costContribution;
    }
  });

  const totalCostDM = optimizedIngredients.reduce((sum, ing) => sum + ing.costContribution, 0);
  const totalCostMN = totalMNWeight > 0 ? totalCostDM / totalMNWeight : 0;
  const cmsPercentageBW = BW > 0 ? (cms / BW) * 100 : 0;
  const waterIntake = 0.05 * BW + 4 * cms;

  const predictedGmd = predictGMD({ ndt: actualNdt, pb: actualPb }, profile, cms);
  const feedConversion = predictedGmd > 0 ? cms / predictedGmd : 0;

  const estimatedCh4DailyVal = optimizedIngredients.reduce((sum, optIng) => {
    const ing = ingredients.find((i) => i.name === optIng.name);
    if (!ing) return sum;
    const intakeDM = (optIng.percentage / 100) * cms;
    return sum + intakeDM * getDefaultCh4Potential(ing);
  }, 0);

  const estimatedCo2DailyVal = estimatedCh4DailyVal * 28;

  const nitrogenIntakeDaily = (cms * (actualPb / 100) * 1000) / 6.25;
  const nitrogenRetentionDaily = (predictedGmd * 0.15 * 1000) / 6.25;
  const nitrogenBalanceDailyVal = Math.max(0, nitrogenIntakeDaily - nitrogenRetentionDaily);

  // Technical Alerts & Metabolic Disorders (with floating-point tolerance)
  const alerts: string[] = [];

  if (
    (result.slack_pb || 0) > 1e-3 ||
    (result.slack_ndt || 0) > 1e-3 ||
    actualPb < (requirements.pbMin || 0) - 0.1 ||
    actualNdt < (requirements.ndtMin || 0) - 0.1
  ) {
    alerts.push('Atenção: Meta nutricional (PB/NDT) não totalmente atingida com os insumos selecionados. Otimizado para o máximo possível.');
  }

  const caPMin = requirements.caPRatioMin ?? 1.5;
  const caPMax = requirements.caPRatioMax ?? 2.5;
  const caPRatio = actualP > 0 ? actualCa / actualP : 0;
  if (caPRatio < caPMin - 0.01) alerts.push(`Relação Ca:P baixa (${caPRatio.toFixed(2)}). Risco de cálculos urinários e desequilíbrio mineral.`);
  if (caPRatio > caPMax + 0.01) alerts.push(`Relação Ca:P alta (${caPRatio.toFixed(2)}).`);

  const eeLimit = requirements.eeMax ?? 7;
  if (actualEe > eeLimit + 0.01) alerts.push(`Extrato Etéreo alto (${actualEe.toFixed(1)}%). Risco de inibição da fibra ruminal e diarreia.`);

  const ureaLimit = requirements.ureaMax ?? 1.0;
  if (totalUrea > ureaLimit + 0.01) alerts.push(`Ureia alta (${totalUrea.toFixed(2)}% da MS). Risco de intoxicação amoniacal.`);

  // Acidosis risk
  if (actualFdn < 15 || concentratePercentage > 85.05) {
    alerts.push(`ALTO RISCO DE ACIDOSE: Baixa fibra (${actualFdn.toFixed(1)}% FDN) e/ou alto concentrado (${concentratePercentage.toFixed(0)}%).`);
  } else if (actualFdn < 19 || concentratePercentage > 75.05) {
    alerts.push(`Risco moderado de acidose subaguda (SARA). Monitore o pH ruminal.`);
  }

  // Tympanism (Bloat) risk
  if (concentratePercentage > 80.05 && actualFdn < 17) {
    alerts.push('Risco de Timpanismo: Dieta com alta fermentescibilidade e baixo estímulo de ruminação.');
  }

  // Laminitis risk
  if (actualFdn < 14) {
    alerts.push('Risco de Laminite: Decorrente de acidose láctica severa por falta de fibra efetiva.');
  }

  const pdrNdtRatio = actualNdt > 0 ? actualPdr / actualNdt : 0;
  if (pdrNdtRatio < 0.098) alerts.push(`Relação PDR:NDT baixa (${pdrNdtRatio.toFixed(2)}). Risco de deficiência de N para bactérias.`);

  return {
    feasible: true,
    ingredients: optimizedIngredients,
    totalCost: totalCostDM,
    totalCostMN,
    cms,
    foragePercentage,
    concentratePercentage,
    cmsPercentageBW,
    forageIntakeMN,
    concentrateIntakeMN,
    forageCostMN,
    concentrateCostMN,
    forageCostPerKgMN: forageIntakeMN > 0 ? forageCostMN / forageIntakeMN : 0,
    concentrateCostPerKgMN: concentrateIntakeMN > 0 ? concentrateCostMN / concentrateIntakeMN : 0,
    forageCostPerKgMS: foragePercentage > 0 ? forageCostMS / (foragePercentage / 100) : 0,
    concentrateCostPerKgMS: concentratePercentage > 0 ? concentrateCostMS / (concentratePercentage / 100) : 0,
    predictedGmd,
    feedConversion,
    waterIntake,
    estimatedCh4Daily: estimatedCh4DailyVal,
    estimatedCo2Daily: estimatedCo2DailyVal,
    nitrogenBalanceDaily: nitrogenBalanceDailyVal,
    optimizationGoal: currentRequirements_goal(requirements.optimizationGoal),
    alerts,
    nutritionalProfile: {
      pb: actualPb,
      ndt: actualNdt,
      fdn: actualFdn,
      ee: actualEe,
      pdr: actualPb > 0 ? (actualPdr / actualPb) * 100 : 0,
      ca: actualCa,
      p: actualP,
      mg: actualMg,
      k: actualK,
      na: actualNa,
      s: actualS,
      vitA: actualVitA,
      vitE: actualVitE,
    },
  };
}

export function recalculateDietWithPercentages(
  percentages: { name: string; percentage: number }[],
  ingredients: Ingredient[],
  requirements: DietRequirements,
  profile: DietAnimalProfile
): DietOptimizationResult {
  const resultObj: Record<string, number> = {
    slack_pb: 0,
    slack_ndt: 0,
  };
  percentages.forEach((p) => {
    resultObj[p.name] = p.percentage;
  });
  return processSolution(resultObj, ingredients, requirements, profile);
}
