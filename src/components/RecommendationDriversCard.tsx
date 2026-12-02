import React, { useState } from 'react';
import {
  Award,
  TrendingUp,
  ShieldAlert,
  Scale,
  ChevronDown,
  ChevronUp,
  Info,
  DollarSign,
  Calculator,
  Layers,
  Zap
} from 'lucide-react';
import { SimulationInputs } from '../types';
import {
  RTUAnimal,
  RTUContractRule,
  RTUModelCalibration,
  RTUAdvancedDecisionConfig,
  RTUBayesianAnimalProfile,
  computeDynamicCarcassYield,
  computeDailyOperationalCost,
  computeMarginalGmd,
  resolveArrobaAtDay,
  computeThermalStressImpact
} from '../services/ultrasoundSlaughterService';

interface RecommendationDriversCardProps {
  animal: RTUAnimal;
  projection: {
    dia: number;
    peso: number;
    aol: number;
    egs: number;
    imf: number;
    lucro: number;
    classificacao: string;
  }[];
  lhsResult: {
    tEstrelaDeterminista: number;
    tEstrelaRobusto: number;
    minDecisionDia?: number;
    feasibleRiskFound?: boolean;
    lucroMedioPorDia: Record<number, number>;
    probabilidadePrejuizo: Record<number, number>;
    var95?: Record<number, number>;
    cvar95?: Record<number, number>;
  } | null;
  contract: RTUContractRule;
  inputs: SimulationInputs;
  calibration: RTUModelCalibration;
  riskTolerance: number;
  lambdaAversao?: number;
  isLot?: boolean;
  advancedConfig?: RTUAdvancedDecisionConfig;
  bayesianProfile?: RTUBayesianAnimalProfile;
}

const TooltipHelp: React.FC<{
  text: string;
  children: React.ReactNode;
  className?: string;
  placement?: 'top' | 'bottom';
  widthClass?: string;
}> = ({ text, children, className, placement = 'top', widthClass = 'w-56' }) => {
  const popupClasses =
    placement === 'top'
      ? 'absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5'
      : 'absolute top-full left-1/2 -translate-x-1/2 mt-2.5';

  const arrowClasses =
    placement === 'top'
      ? 'absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#0b0f19]'
      : 'absolute bottom-full left-1/2 -translate-x-1/2 border-4 border-transparent border-b-[#0b0f19]';

  return (
    <div className={`group relative hover:z-[999999] ${className || 'inline-block'}`}>
      {children}
      <div
        className={`${popupClasses} ${widthClass} p-2.5 bg-[#0b0f19] text-slate-200 text-[10px] font-normal leading-normal rounded-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 z-[999999] shadow-2xl border border-slate-800 text-center font-sans normal-case tracking-normal`}
      >
        {text}
        <div className={arrowClasses}></div>
      </div>
    </div>
  );
};

export const RecommendationDriversCard: React.FC<RecommendationDriversCardProps> = ({
  animal,
  projection,
  lhsResult,
  contract,
  inputs,
  calibration,
  riskTolerance,
  lambdaAversao = 0.20,
  isLot = false,
  advancedConfig,
  bayesianProfile
}) => {
  const [showFormulas, setShowFormulas] = useState(false);

  const maxExamDia =
    animal.exames && animal.exames.length > 0
      ? Math.max(...animal.exames.map(ex => ex.diaDeCocho))
      : 0;

  // Seleciona o ponto mais próximo do dia do último exame na projeção
  const findNearestPoint = (targetDia: number) => {
    if (!projection || projection.length === 0) return null;
    return projection.reduce((best, curr) =>
      Math.abs(curr.dia - targetDia) < Math.abs(best.dia - targetDia) ? curr : best
    );
  };

  const fallbackPoint = {
    dia: maxExamDia,
    peso: animal.pesoEntrada,
    aol: 50,
    egs: 1.5,
    imf: 1.0,
    lucro: 0,
    classificacao: '2_escassa'
  };

  const pointHoje = findNearestPoint(maxExamDia) || fallbackPoint;
  const currentDia = pointHoje.dia;

  const tEstrelaDet = lhsResult?.tEstrelaDeterminista ?? Math.max(30, currentDia);
  const pointDet = findNearestPoint(tEstrelaDet) || pointHoje;

  const tEstrelaRob = lhsResult?.tEstrelaRobusto ?? Math.max(30, currentDia);
  const pointRob = findNearestPoint(tEstrelaRob) || pointHoje;
  const diasRestantes = Math.max(0, tEstrelaRob - currentDia);

  const findNearestRisk = (targetDia: number): number => {
    if (!lhsResult?.probabilidadePrejuizo) return 0;
    if (lhsResult.probabilidadePrejuizo[targetDia] !== undefined) {
      return lhsResult.probabilidadePrejuizo[targetDia];
    }
    const keys = Object.keys(lhsResult.probabilidadePrejuizo).map(Number);
    if (keys.length === 0) return 0;
    const nearest = keys.reduce((a, b) => (Math.abs(b - targetDia) < Math.abs(a - targetDia) ? b : a));
    return lhsResult.probabilidadePrejuizo[nearest] ?? 0;
  };

  const lucroHoje = pointHoje.lucro;
  const probHoje = findNearestRisk(currentDia);

  const lucroDet = pointDet.lucro;
  const probDet = findNearestRisk(tEstrelaDet);

  const lucroRob = pointRob.lucro;
  const probRob = findNearestRisk(tEstrelaRob);
  const feasibleRiskFound = lhsResult?.feasibleRiskFound ?? (probRob <= riskTolerance * 100);

  const diferencialLucro = lucroRob - lucroHoje;
  const egsRob = pointRob.egs;
  const classificacaoRob = pointRob.classificacao;
  const regraEgs = contract.gradeAcabamentoEGS.find(r => r.categoria === classificacaoRob);

  const egsCategoryMap: Record<string, { label: string; colorClass: string }> = {
    '1_ausente': { label: 'Ausente (< 1,0 mm)', colorClass: 'text-rose-400' },
    '2_escassa': { label: 'Escassa (1,0–2,9 mm)', colorClass: 'text-amber-300' },
    '3_mediana': { label: 'Mediana (3,0–5,9 mm)', colorClass: 'text-emerald-300' },
    '4_uniforme': { label: 'Uniforme (6,0–10,0 mm)', colorClass: 'text-teal-300' },
    '5_excessiva': { label: 'Excessiva (> 10,0 mm)', colorClass: 'text-purple-300' }
  };

  const currentCategoryInfo = egsCategoryMap[classificacaoRob] || egsCategoryMap['3_mediana'];

  let egsFinanceImpactText = 'R$ 0,00/@ (neutro)';
  let isEgsBonus = false;
  let isEgsPenalty = false;

  if (regraEgs) {
    if (regraEgs.bonificacaoMoeda > 0) {
      egsFinanceImpactText = `+R$ ${regraEgs.bonificacaoMoeda.toFixed(2)}/@ (bônus)`;
      isEgsBonus = true;
    } else if (regraEgs.penalizacaoMoeda > 0) {
      egsFinanceImpactText = `-R$ ${regraEgs.penalizacaoMoeda.toFixed(2)}/@ (deságio)`;
      isEgsPenalty = true;
    }
  }

  // PCQ e Rendimento no ponto robusto usando exatamente o mesmo motor de cálculo
  const useThermalStress = advancedConfig?.useThermalStress ?? true;
  const rcAdjustmentPp = bayesianProfile?.rcAdjustmentPp ?? 0;
  const rcCorrente = computeDynamicCarcassYield(tEstrelaRob, inputs, calibration, rcAdjustmentPp);
  const pesoVivoFinal = pointRob.peso * (1 - (inputs.quebraPesoTransportePerc || 0) / 100);
  const pcqKg = pesoVivoFinal * (rcCorrente / 100);
  const pcqArrobas = pcqKg / 15;

  const isCarcacaLeve = pcqKg < contract.pesoMinCarcacaKg;
  const isCarcacaPesada = pcqKg > contract.pesoMaxCarcacaKg;

  // Eficiência marginal diária no ponto robusto (alinhada ao motor econômico com ITH, Bayesiano e Curva Futura)
  const { custoTotalDiaSobrevivente } = computeDailyOperationalCost(inputs, useThermalStress, animal.raca);
  const thermal = computeThermalStressImpact(animal.raca, inputs, useThermalStress);
  const gmdEffectiveBase = bayesianProfile
    ? bayesianProfile.gmdPosterior
    : Math.max(0.1, inputs.gmd * (calibration.multiplierGmd || 1.0) * (1 - thermal.gmdLossPerc / 100));
  const gmdMarginal = computeMarginalGmd(gmdEffectiveBase, tEstrelaRob);
  const custoKgGanho = custoTotalDiaSobrevivente / Math.max(0.1, gmdMarginal);

  const arrobaDia = resolveArrobaAtDay(tEstrelaRob, contract.basePrecoArroba, advancedConfig?.futures).effectiveBaseArroba;
  const bonifMult = 1 + Math.max(0, inputs.bonificacaoPerc || 0) / 100;
  const receitaKgGanho =
    (rcCorrente / 100) * (1 - (inputs.quebraPesoTransportePerc || 0) / 100) * (arrobaDia / 15) * bonifMult;

  const bayTurnoverEnabled = Boolean(advancedConfig?.bayTurnover?.enabled && (advancedConfig.bayTurnover.dailyOpportunityCost || 0) > 0);
  const bayDailyRent = bayTurnoverEnabled ? (advancedConfig?.bayTurnover?.dailyOpportunityCost || 0) : 0;
  const bayVazioDias = advancedConfig?.bayTurnover?.vazioSanitarioDias ?? 6;
  const retornoAnualBaia = (lucroRob / Math.max(30, tEstrelaRob + bayVazioDias)) * 365;

  return (
    <div className="bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 space-y-5 text-left">
      {/* Cabeçalho objetivo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400 shrink-0">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Por que o modelo recomenda este momento de abate?
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isLot
                ? 'Comparação entre abater hoje, buscar o pico teórico e proteger a margem sob risco no lote.'
                : bayesianProfile
                ? `Perfil individual ${bayesianProfile.classificacaoDesempenho.toUpperCase()} (GMD Bayesiano ${bayesianProfile.gmdPosterior.toFixed(2)} vs Prior ${bayesianProfile.gmdPrior.toFixed(2)} kg/d).`
                : 'Comparação entre abater hoje, buscar o pico teórico e proteger a margem sob risco neste animal.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowFormulas(!showFormulas)}
          className="text-[11px] font-semibold px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Calculator className="w-3.5 h-3.5 text-teal-400" />
          <span>{showFormulas ? 'Ocultar Equações' : 'Ver Equações do Modelo'}</span>
          {showFormulas ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* 3 Cenários Lado a Lado */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            Comparativo das 3 Janelas de Decisão
          </span>
          {diferencialLucro !== 0 && (
            <span className={`text-[11px] font-mono font-bold tabular-nums ${diferencialLucro >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
              Diferença Robusto vs Hoje: {diferencialLucro >= 0 ? '+' : ''}R$ {diferencialLucro.toFixed(2)}/ani
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Cenário 1: Hoje */}
          <div className="bg-[#090e1a] p-4 rounded-xl border border-slate-800/80 space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                {currentDia === 0 ? '1. Posição na Entrada' : '1. Abate Hoje'}
                <TooltipHelp text={currentDia === 0 ? 'Referência teórica do animal recém-alojado antes do período mínimo de adaptação/terminação (30d).' : 'Resultado estimado se o abate ocorresse na data do último exame RTU registrado.'} widthClass="w-56">
                  <Info className="w-3 h-3 text-slate-500 hover:text-slate-300 cursor-pointer" />
                </TooltipHelp>
              </span>
              <span className="text-xs font-mono font-bold text-sky-400 tabular-nums">
                {currentDia === 0 ? 'Dia 0 (Entrada)' : `Dia ${currentDia}`}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase block">Lucro Projetado</span>
              <p className="text-lg font-bold font-mono text-slate-100 tabular-nums">
                R$ {lucroHoje.toFixed(2)}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] border-t border-slate-800/60">
              <div>
                <span className="text-[9px] text-slate-500 uppercase block">Risco de Prejuízo</span>
                <span className={`font-mono font-bold tabular-nums ${probHoje > riskTolerance * 100 ? 'text-rose-400' : 'text-slate-300'}`}>
                  {probHoje.toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-[9px] text-slate-500 uppercase block">EGS Atual</span>
                <span className="font-mono font-bold text-slate-300 tabular-nums">{pointHoje.egs.toFixed(2)} mm</span>
              </div>
            </div>
          </div>

          {/* Cenário 2: Determinístico */}
          <div className="bg-[#090e1a] p-4 rounded-xl border border-slate-800/80 space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
              <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                2. Pico Determinístico
                <TooltipHelp text="Dia de maior lucro na curva média, sem descontar a volatilidade de arroba, dieta ou desempenho." widthClass="w-60">
                  <Info className="w-3 h-3 text-slate-500 hover:text-slate-300 cursor-pointer" />
                </TooltipHelp>
              </span>
              <span className="text-xs font-mono font-bold text-amber-400 tabular-nums">Dia {tEstrelaDet}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase block">Lucro Máximo Médio</span>
              <p className="text-lg font-bold font-mono text-amber-300 tabular-nums">
                R$ {lucroDet.toFixed(2)}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] border-t border-slate-800/60">
              <div>
                <span className="text-[9px] text-slate-500 uppercase block">Risco de Prejuízo</span>
                <span className={`font-mono font-bold tabular-nums ${probDet > riskTolerance * 100 ? 'text-rose-400' : 'text-amber-300'}`}>
                  {probDet.toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-[9px] text-slate-500 uppercase block">EGS Projetada</span>
                <span className="font-mono font-bold text-slate-300 tabular-nums">{pointDet.egs.toFixed(2)} mm</span>
              </div>
            </div>
          </div>

          {/* Cenário 3: Ótimo Robusto */}
          <div className="bg-[#0b1f19] p-4 rounded-xl border border-emerald-500/40 space-y-2.5">
            <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
              <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                3. Recomendado (Robusto)
                <TooltipHelp text="Busca o melhor abate futuro (≥ dia atual e ≥ 30d de cocho), maximizando E[L] − λ·CVaR 95% dentro da tolerância de risco." widthClass="w-64">
                  <Info className="w-3 h-3 text-emerald-400/80 hover:text-emerald-200 cursor-pointer" />
                </TooltipHelp>
              </span>
              <span className="text-xs font-mono font-bold text-emerald-300 tabular-nums">
                Dia {tEstrelaRob} ({diasRestantes === 0 ? 'Agora' : `+${diasRestantes}d`})
              </span>
            </div>
            <div>
              <span className="text-[10px] text-emerald-400/80 uppercase block">Lucro no Ponto Ótimo</span>
              <p className="text-lg font-bold font-mono text-emerald-400 tabular-nums">
                R$ {lucroRob.toFixed(2)}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] border-t border-emerald-500/20">
              <div>
                <span className="text-[9px] text-emerald-400/80 uppercase block">Risco de Prejuízo</span>
                <span className={`font-mono font-bold tabular-nums ${feasibleRiskFound ? 'text-teal-300' : 'text-amber-300'}`}>
                  {probRob.toFixed(1)}% {feasibleRiskFound ? '(ok)' : '(melhor equilíbrio)'}
                </span>
              </div>
              <div>
                <span className="text-[9px] text-emerald-400/80 uppercase block">EGS Projetada</span>
                <span className="font-mono font-bold text-emerald-300 tabular-nums">{pointRob.egs.toFixed(2)} mm</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Vetores Explicativos */}
      <div className="space-y-3 pt-2 border-t border-slate-800/80">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" />
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">
            Os 4 Vetores da Recomendação (no Dia {tEstrelaRob})
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Vetor 1: EGS */}
          <div className="bg-[#090e1a] p-4 rounded-xl border border-slate-800/80 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  1. Acabamento (EGS)
                </span>
                <span className={`text-[11px] font-mono font-bold ${currentCategoryInfo.colorClass}`}>
                  {currentCategoryInfo.label}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Atinge <strong className="text-emerald-400 font-mono">{egsRob.toFixed(2)} mm</strong> no Dia {tEstrelaRob}, enquadrando a carcaça no farol do contrato ({contract.nomeFrigorifico}).
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs">
              <span className="text-slate-400">Efeito na arroba:</span>
              <span className={`font-mono font-bold tabular-nums ${isEgsBonus ? 'text-emerald-400' : isEgsPenalty ? 'text-rose-400' : 'text-slate-300'}`}>
                {egsFinanceImpactText}
              </span>
            </div>
          </div>

          {/* Vetor 2: PCQ */}
          <div className="bg-[#090e1a] p-4 rounded-xl border border-slate-800/80 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-teal-400" />
                  2. Peso de Carcaça Quente (PCQ)
                </span>
                <span className="text-[11px] font-mono font-bold text-teal-300 tabular-nums">
                  {pcqKg.toFixed(1)} kg ({pcqArrobas.toFixed(1)}@)
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {isCarcacaLeve
                  ? `Fica abaixo do mínimo contratual (${contract.pesoMinCarcacaKg} kg), sofrendo deságio de -R$ ${contract.desagioPesoFora.toFixed(2)}/@.`
                  : isCarcacaPesada
                  ? `Ultrapassa o teto contratual (${contract.pesoMaxCarcacaKg} kg), sujeitando a lote ao deságio de -R$ ${contract.desagioPesoFora.toFixed(2)}/@.`
                  : `Permanece dentro da faixa isenta de deságio (${contract.pesoMinCarcacaKg} a ${contract.pesoMaxCarcacaKg} kg), preservando o preço cheio.`}
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs">
              <span className="text-slate-400">
                Rendimento projetado{rcAdjustmentPp !== 0 ? ` (${rcAdjustmentPp >= 0 ? '+' : ''}${rcAdjustmentPp.toFixed(2)} pp ind.)` : ''}:
              </span>
              <span className="font-mono font-bold text-teal-300 tabular-nums">{rcCorrente.toFixed(2)}%</span>
            </div>
          </div>

          {/* Vetor 3: Eficiência Marginal & Giro de Baia */}
          <div className="bg-[#090e1a] p-4 rounded-xl border border-slate-800/80 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-amber-400" />
                  3. Retorno Marginal & Giro de Baia
                </span>
                <span className="text-[11px] font-mono font-bold text-amber-300 tabular-nums">
                  GMD {gmdMarginal.toFixed(2)} kg/d
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                No Dia {tEstrelaRob}, o ganho desacelera para <strong className="text-white">{gmdMarginal.toFixed(2)} kg/d</strong> (custo <strong className="text-amber-300 font-mono">R$ {custoKgGanho.toFixed(2)}/kg</strong>).
                {bayTurnoverEnabled && ` Giro de baia desconta R$ ${bayDailyRent.toFixed(2)}/dia para maximizar R$/baia/ano.`}
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs tabular-nums">
              <span className="text-slate-400">
                {bayTurnoverEnabled ? 'Retorno anualizado/baia:' : 'Receita por kg vivo adicional:'}
              </span>
              <span className="font-mono font-bold text-amber-300">
                {bayTurnoverEnabled
                  ? `R$ ${retornoAnualBaia.toFixed(0)}/ano (R$ ${receitaKgGanho.toFixed(2)}/kg)`
                  : `R$ ${receitaKgGanho.toFixed(2)}/kg`}
              </span>
            </div>
          </div>

          {/* Vetor 4: Risco Estocástico */}
          <div className="bg-[#090e1a] p-4 rounded-xl border border-slate-800/80 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-purple-400" />
                  4. Proteção contra Risco (LHS)
                </span>
                <span className="text-[11px] font-mono font-bold text-purple-300 tabular-nums">
                  Risco {probRob.toFixed(1)}%
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {tEstrelaRob < tEstrelaDet
                  ? `Antecipa o abate em ${tEstrelaDet - tEstrelaRob} dias frente ao pico médio, reduzindo a chance de prejuízo de ${probDet.toFixed(1)}% para ${probRob.toFixed(1)}%.`
                  : tEstrelaRob === tEstrelaDet
                  ? `O pico determinístico (Dia ${tEstrelaDet}) já atende ao critério robusto, mantendo o risco em ${probRob.toFixed(1)}% abaixo do teto de ${(riskTolerance * 100).toFixed(0)}%.`
                  : `Estende até o Dia ${tEstrelaRob} para capturar bônus/peso adicionais mantendo o risco em ${probRob.toFixed(1)}%.`}
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs">
              <span className="text-slate-400">Tolerância máxima configurada:</span>
              <span className="font-mono font-bold text-purple-300 tabular-nums">{(riskTolerance * 100).toFixed(0)}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Painel Expansível: Equações Reais Executadas no Código */}
      {showFormulas && (
        <div className="bg-[#060912] p-4 rounded-xl border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-800/80 pb-2">
            <Calculator className="w-4 h-4 text-teal-400" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Equações Ativas no Motor Biológico-Econômico
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-slate-300">
            <div className="space-y-1.5 bg-[#0a0f1d] p-3 rounded-lg border border-slate-800/70">
              <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider block">
                1. Lucro Líquido & Curva Futura P_@(t)
              </span>
              <div className="font-mono text-[10px] bg-[#04060c] p-2 rounded text-slate-200 border border-slate-800/80 overflow-x-auto">
                {'L(t) = (PCQ/15)×P_@(t) + Bônus + Esterco + CO₂ − [Compra + Dieta(ITH) + Op + TMA + Taxas]'}
              </div>
              <p className="text-[10px] text-slate-400 leading-snug">
                Combina curva B3/sazonal + base regional + parcela travada (hedge), ITH sobre GMD/CMS, bonificação e grade EGS/PCQ/IMF.
              </p>
            </div>

            <div className="space-y-1.5 bg-[#0a0f1d] p-3 rounded-lg border border-slate-800/70">
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                2. Critério Estocástico, Giro de Baia & Difusão √Δt
              </span>
              <div className="font-mono text-[10px] bg-[#04060c] p-2 rounded text-slate-200 border border-slate-800/80 overflow-x-auto">
                {`t* = argmax [ E[L(t)] − ${bayDailyRent.toFixed(2)}·t − ${lambdaAversao.toFixed(2)}·CVaR95(t) ]   σ(t) ∝ √(Δt/T)`}
              </div>
              <p className="text-[10px] text-slate-400 leading-snug">
                Avalia datas futuras (≥ dia atual e 30d), descontando o custo de oportunidade do giro de baia e escalando choques pela raiz do horizonte.
              </p>
            </div>

            <div className="space-y-1.5 bg-[#0a0f1d] p-3 rounded-lg border border-slate-800/70">
              <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                3. Deposição Alométrica NASEM 2016 / BR-CORTE
              </span>
              <div className="font-mono text-[10px] bg-[#04060c] p-2 rounded text-slate-200 border border-slate-800/80 overflow-x-auto">
                {'ΔEGS = ΔPV × k_egs × (PV_médio / PV_ref)^α_egs × Mult_EGS'}
              </div>
              <p className="text-[10px] text-slate-400 leading-snug">
                O ganho de PV é integrado dia a dia após o último exame; AOL, EGS e IMF evoluem por razão de maturidade (PV/PV_ref) conforme raça, sexo e porte.
              </p>
            </div>

            <div className="space-y-1.5 bg-[#0a0f1d] p-3 rounded-lg border border-slate-800/70">
              <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider block">
                4. Atualização Bayesiana Individual & RC(t)
              </span>
              <div className="font-mono text-[10px] bg-[#04060c] p-2 rounded text-slate-200 border border-slate-800/80 overflow-x-auto">
                {'GMD_post = (τ₀·GMD_prior + Σ τ_i·GMD_obs,i) / (τ₀ + Σ τ_i) • RC_ind = RC(t) + ΔRC_AOL,EGS'}
              </div>
              <p className="text-[10px] text-slate-400 leading-snug">
                Combina o prior do lote/dieta com as pesagens reais e exames RTU de cada animal, reduzindo a incerteza conforme o histórico cresce.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
