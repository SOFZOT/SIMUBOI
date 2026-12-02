import React, { useState } from 'react';
import {
  TrendingUp,
  RefreshCw,
  Scale,
  Sliders,
  RotateCcw,
  CheckCircle2,
  Thermometer,
  Brain,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import { SimulationInputs, MarketPrice } from '../types';
import {
  CopulaType,
  RTUContractRule,
  RTUFuturesConfig,
  RTUBayTurnoverConfig,
  CONTRACT_PRESETS,
  REGIONAL_BASIS_PRESETS,
  buildDefaultFuturesCurve,
  resolveArrobaAtDay,
  computeAutoBayDailyOpportunity,
  computeThermalStressImpact,
  resolveEffectiveStochasticParams
} from '../services/ultrasoundSlaughterService';

export interface UltrasoundDecisionConfigPanelProps {
  inputs: SimulationInputs;
  contract: RTUContractRule;
  setContract: React.Dispatch<React.SetStateAction<RTUContractRule>>;
  syncArrobaWithParams: boolean;
  setSyncArrobaWithParams: (val: boolean) => void;
  futuresConfig: RTUFuturesConfig;
  setFuturesConfig: React.Dispatch<React.SetStateAction<RTUFuturesConfig>>;
  bayTurnoverConfig: RTUBayTurnoverConfig;
  setBayTurnoverConfig: React.Dispatch<React.SetStateAction<RTUBayTurnoverConfig>>;
  bayAutoSync: boolean;
  setBayAutoSync: (val: boolean) => void;
  useBayesianIndividual: boolean;
  setUseBayesianIndividual: (val: boolean) => void;
  useUserRiskParams: boolean;
  setUseUserRiskParams: (val: boolean) => void;
  useThermalStress: boolean;
  setUseThermalStress: (val: boolean) => void;
  lhsIterations: number;
  setLhsIterations: (val: number) => void;
  simSeed: number;
  setSimSeed: (val: number) => void;
  lambdaAversao: number;
  setLambdaAversao: (val: number) => void;
  riskTolerance: number;
  setRiskTolerance: (val: number) => void;
  copulaType: CopulaType;
  setCopulaType: (val: CopulaType) => void;
  marketPrices?: MarketPrice[];
  lotStartDate?: string;
}

type ConfigSection = 'futures' | 'turnover' | 'contract' | 'stochastic';

const EGS_CATEGORY_LABELS: Record<string, string> = {
  '1_ausente': '1 — Ausente (< 1,0 mm)',
  '2_escassa': '2 — Escassa (1,0–2,9 mm)',
  '3_mediana': '3 — Mediana (3,0–5,9 mm)',
  '4_uniforme': '4 — Uniforme (6,0–10,0 mm)',
  '5_excessiva': '5 — Excessiva (> 10,0 mm)'
};

export const UltrasoundDecisionConfigPanel: React.FC<UltrasoundDecisionConfigPanelProps> = ({
  inputs,
  contract,
  setContract,
  syncArrobaWithParams,
  setSyncArrobaWithParams,
  futuresConfig,
  setFuturesConfig,
  bayTurnoverConfig,
  setBayTurnoverConfig,
  bayAutoSync,
  setBayAutoSync,
  useBayesianIndividual,
  setUseBayesianIndividual,
  useUserRiskParams,
  setUseUserRiskParams,
  useThermalStress,
  setUseThermalStress,
  lhsIterations,
  setLhsIterations,
  simSeed,
  setSimSeed,
  lambdaAversao,
  setLambdaAversao,
  riskTolerance,
  setRiskTolerance,
  copulaType,
  setCopulaType,
  marketPrices,
  lotStartDate
}) => {
  const [section, setSection] = useState<ConfigSection>('futures');
  const [selectedUfBasis, setSelectedUfBasis] = useState<string>('SP');

  const effectiveSpot = syncArrobaWithParams && inputs.precoBoiGordo > 0
    ? inputs.precoBoiGordo
    : contract.basePrecoArroba;

  const thermalImpact = computeThermalStressImpact(inputs.raca || 'nelore', inputs, useThermalStress);
  const stochParams = resolveEffectiveStochasticParams(inputs, useUserRiskParams);
  const autoBaySuggested = computeAutoBayDailyOpportunity(
    inputs,
    { ...contract, basePrecoArroba: effectiveSpot },
    bayTurnoverConfig.vazioSanitarioDias
  );

  const forwardPreviewData = [0, 30, 60, 90, 120, 150, 180].map(dia => {
    const res = resolveArrobaAtDay(dia, effectiveSpot, futuresConfig);
    return {
      dia,
      mercado: Math.round(res.marketExpectedArroba * 100) / 100,
      efetivo: Math.round(res.effectiveBaseArroba * 100) / 100,
      travado: Math.round(res.hedgePrice * 100) / 100
    };
  });

  const handleApplyUfBasis = (uf: string) => {
    setSelectedUfBasis(uf);
    let diff = REGIONAL_BASIS_PRESETS[uf] ?? 0;

    if (marketPrices && marketPrices.length > 0) {
      const spEntry = marketPrices.find(m => m.state.toUpperCase().startsWith('SP'));
      const ufEntry = marketPrices.find(m => m.state.toUpperCase().startsWith(uf));
      if (spEntry && ufEntry && spEntry.boiGordo > 0 && ufEntry.boiGordo > 0) {
        diff = Math.round((ufEntry.boiGordo - spEntry.boiGordo) * 100) / 100;
      }
    }

    setFuturesConfig(prev => ({ ...prev, baseRegionalDiff: diff }));
  };

  const handleResetFuturesCurve = () => {
    setFuturesConfig(prev => ({
      ...prev,
      curvaMensal: buildDefaultFuturesCurve(effectiveSpot, lotStartDate)
    }));
  };

  const handleUpdateFuturesPoint = (mesOffset: number, precoB3: number) => {
    setFuturesConfig(prev => ({
      ...prev,
      curvaMensal: prev.curvaMensal.map(pt =>
        pt.mesOffset === mesOffset ? { ...pt, precoB3: Math.max(80, precoB3) } : pt
      )
    }));
  };

  const handleApplyContractPreset = (presetId: string) => {
    const found = CONTRACT_PRESETS.find(p => p.id === presetId);
    if (!found) return;
    setContract({
      ...found,
      basePrecoArroba: syncArrobaWithParams && inputs.precoBoiGordo > 0
        ? inputs.precoBoiGordo
        : found.basePrecoArroba,
      gradeAcabamentoEGS: found.gradeAcabamentoEGS.map(g => ({ ...g })),
      gradeMarmoreioIMF: found.gradeMarmoreioIMF?.map(m => ({ ...m }))
    });
  };

  const handleUpdateEgsTier = (
    categoria: string,
    field: 'bonificacaoMoeda' | 'penalizacaoMoeda',
    val: number
  ) => {
    setContract(prev => ({
      ...prev,
      gradeAcabamentoEGS: prev.gradeAcabamentoEGS.map(g =>
        g.categoria === categoria ? { ...g, [field]: Math.max(0, val) } : g
      )
    }));
  };

  const handleUpdateImfTier = (index: number, bonificacaoMoeda: number) => {
    setContract(prev => ({
      ...prev,
      gradeMarmoreioIMF: (prev.gradeMarmoreioIMF || []).map((t, i) =>
        i === index ? { ...t, bonificacaoMoeda: Math.max(0, bonificacaoMoeda) } : t
      )
    }));
  };

  const corr = stochParams.corrMatrix;
  const receitaEstercoTotal = Math.max(0, (inputs.precoEsterco || 0) * (inputs.quantidadeEsterco || 0));

  return (
    <div className="space-y-4">
      {/* Navegação objetiva em 4 blocos */}
      <div className="bg-[#0e1422] p-2 rounded-xl border border-slate-800/80 grid grid-cols-2 lg:grid-cols-4 gap-2">
        {[
          { id: 'futures' as const, label: '1. Preço Futuro & Hedge (B3)', icon: TrendingUp },
          { id: 'turnover' as const, label: '2. Giro de Baia & Parâmetros', icon: RefreshCw },
          { id: 'contract' as const, label: '3. Contrato Frigorífico (Farol)', icon: Scale },
          { id: 'stochastic' as const, label: '4. Estocástico (LHS & Cópula)', icon: Sliders }
        ].map(item => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`px-3 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer border ${
                active
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-[#090e1a] text-slate-400 border-slate-800/80 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================
          BLOCO 1: CURVA DE PREÇO FUTURO B3, HEDGE & DIFUSÃO TEMPORAL
          ================================================================ */}
      {section === 'futures' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Curva de Preço Futuro B3 & Exposição ao Mercado
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Projeta a arroba esperada por mês de embarque com diferencial regional e separa a parcela travada (hedge) do mercado físico.
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-emerald-300 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={futuresConfig.enabled}
                  onChange={(e) => setFuturesConfig(prev => ({ ...prev, enabled: e.target.checked }))}
                  className="accent-emerald-500 w-4 h-4 cursor-pointer"
                />
                <span>Ativar Curva Futura</span>
              </label>
            </div>

            {/* Modo + Base Regional */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Modo da Curva</label>
                <select
                  value={futuresConfig.mode}
                  onChange={(e) =>
                    setFuturesConfig(prev => ({ ...prev, mode: e.target.value as 'curve' | 'seasonal' }))
                  }
                  className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-2.5 py-2 text-white outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="curve">Curva Mensal B3 (M0..M+6)</option>
                  <option value="seasonal">Tendência Sazonal (%/mês)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Praça (Base vs SP)</label>
                <select
                  value={selectedUfBasis}
                  onChange={(e) => handleApplyUfBasis(e.target.value)}
                  className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-2.5 py-2 text-white outline-none focus:border-emerald-500 cursor-pointer"
                >
                  {Object.entries(REGIONAL_BASIS_PRESETS).map(([uf, val]) => (
                    <option key={uf} value={uf}>
                      {uf} ({val >= 0 ? `+R$ ${val.toFixed(1)}` : `-R$ ${Math.abs(val).toFixed(1)}`}/@)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Base Regional (R$/@)</label>
                <input
                  type="number"
                  step="0.5"
                  value={futuresConfig.baseRegionalDiff}
                  onChange={(e) =>
                    setFuturesConfig(prev => ({ ...prev, baseRegionalDiff: Number(e.target.value) || 0 }))
                  }
                  className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono tabular-nums focus:border-emerald-500 outline-none"
                />
              </div>
            </div>

            {futuresConfig.mode === 'curve' ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                    Vencimentos B3 Esperados (R$/@ bruto B3 antes da base regional)
                  </span>
                  <button
                    type="button"
                    onClick={handleResetFuturesCurve}
                    className="text-[11px] text-teal-400 hover:text-teal-300 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Recarregar de R$ {effectiveSpot.toFixed(0)}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-xs">
                  {futuresConfig.curvaMensal.map(pt => (
                    <div key={pt.mesOffset} className="bg-[#090e1a] p-2 rounded-lg border border-slate-800/80 space-y-1">
                      <span className="text-[10px] text-slate-400 font-semibold block truncate" title={pt.mesLabel}>
                        {pt.mesLabel}
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        value={pt.precoB3}
                        onChange={(e) => handleUpdateFuturesPoint(pt.mesOffset, Number(e.target.value))}
                        className="w-full bg-[#060912] border border-slate-800 rounded px-2 py-1 text-white font-mono text-xs tabular-nums focus:border-emerald-500 outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-[#090e1a] p-3.5 rounded-lg border border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    Variação Mensal Esperada (%/mês)
                  </label>
                  <input
                    type="number"
                    step="0.2"
                    min="-10"
                    max="10"
                    value={futuresConfig.tendenciaSazonalMensalPerc}
                    onChange={(e) =>
                      setFuturesConfig(prev => ({
                        ...prev,
                        tendenciaSazonalMensalPerc: Number(e.target.value) || 0
                      }))
                    }
                    className="w-full bg-[#060912] border border-slate-800 rounded-lg px-3 py-1.5 text-white font-mono tabular-nums focus:border-emerald-500 outline-none"
                  />
                </div>
                <div className="flex items-center text-[11px] text-slate-400">
                  Aplica taxa composta mensal sobre R$ {effectiveSpot.toFixed(2)}/@ somada à base regional de{' '}
                  {futuresConfig.baseRegionalDiff >= 0 ? '+' : ''}R$ {futuresConfig.baseRegionalDiff.toFixed(2)}/@.
                </div>
              </div>
            )}

            {/* Hedge + Volatilidade Temporal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/80 text-xs">
              <div className="bg-[#090e1a] p-3.5 rounded-lg border border-slate-800/80 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-teal-400 uppercase">Parcela Travada (Hedge)</span>
                  <span className="font-mono font-bold text-white tabular-nums">{futuresConfig.hedgeRatioPerc}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={futuresConfig.hedgeRatioPerc}
                  onChange={(e) =>
                    setFuturesConfig(prev => ({ ...prev, hedgeRatioPerc: Number(e.target.value) }))
                  }
                  className="w-full accent-emerald-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg appearance-none"
                />
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] text-slate-400">Preço Travado (R$/@):</span>
                  <input
                    type="number"
                    step="0.5"
                    value={futuresConfig.hedgePriceArroba}
                    onChange={(e) =>
                      setFuturesConfig(prev => ({
                        ...prev,
                        hedgePriceArroba: Math.max(80, Number(e.target.value) || effectiveSpot)
                      }))
                    }
                    className="w-24 bg-[#060912] border border-slate-800 rounded px-2 py-1 text-right font-mono text-white tabular-nums focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div className="bg-[#090e1a] p-3.5 rounded-lg border border-slate-800/80 flex flex-col justify-between space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={futuresConfig.usarDifusaoTemporal}
                    onChange={(e) =>
                      setFuturesConfig(prev => ({ ...prev, usarDifusaoTemporal: e.target.checked }))
                    }
                    className="accent-emerald-500 w-4 h-4 mt-0.5 shrink-0 cursor-pointer"
                  />
                  <div>
                    <span className="text-[11px] font-bold text-white block">
                      Volatilidade Proporcional ao Horizonte (σ√Δt)
                    </span>
                    <span className="text-[10px] text-slate-400 leading-snug block mt-0.5">
                      Escala o desvio de arroba e dieta por √(Δt / {Math.max(30, inputs.tempoAlimentacao || 90)}d), evitando que o Dia 35 tenha a mesma dispersão do Dia 160.
                    </span>
                  </div>
                </label>
                <div className="text-[10px] font-mono text-emerald-400 flex justify-between pt-1 border-t border-slate-800/60 tabular-nums">
                  <span>Exposição ao spot: {(100 - futuresConfig.hedgeRatioPerc).toFixed(0)}%</span>
                  <span>{futuresConfig.usarDifusaoTemporal ? 'Difusão √Δt ativa' : 'σ constante'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Gráfico Preview da Curva Efetiva */}
          <div className="lg:col-span-5 bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 flex flex-col justify-between space-y-3">
            <div className="border-b border-slate-800/80 pb-2.5">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Arroba Efetiva Projetada (R$/@)
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {futuresConfig.enabled
                  ? `Composição de ${futuresConfig.hedgeRatioPerc}% travado (R$ ${futuresConfig.hedgePriceArroba.toFixed(0)}) + ${100 - futuresConfig.hedgeRatioPerc}% físico ajustado.`
                  : `Curva futura desativada — usando preço fixo de R$ ${effectiveSpot.toFixed(2)}/@ em todo o horizonte.`}
              </p>
            </div>

            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={forwardPreviewData} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#131c2e" />
                  <XAxis dataKey="dia" stroke="#475569" tick={{ fontSize: 9 }} tickFormatter={(v) => `${v}d`} />
                  <YAxis domain={['auto', 'auto']} stroke="#94a3b8" tick={{ fontSize: 9 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090d16',
                      border: '1px solid #1e293b',
                      borderRadius: '10px',
                      fontSize: '11px'
                    }}
                  />
                  {futuresConfig.hedgeRatioPerc > 0 && futuresConfig.enabled && (
                    <ReferenceLine
                      y={futuresConfig.hedgePriceArroba}
                      stroke="#38bdf8"
                      strokeDasharray="4 4"
                      label={{ value: 'Hedge', fill: '#38bdf8', fontSize: 9, position: 'insideTopRight' }}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="mercado"
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    strokeWidth={2}
                    name="Mercado B3 + Base (R$/@)"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="efetivo"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    name="Preço Efetivo Lote (R$/@)"
                    dot={{ r: 3, fill: '#10b981' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-800/80 font-mono tabular-nums">
              <div className="bg-[#090e1a] p-2.5 rounded-lg border border-slate-800/80">
                <span className="text-[9px] font-sans text-slate-400 uppercase block">Dia 30</span>
                <span className="font-bold text-white">R$ {forwardPreviewData[1]?.efetivo.toFixed(2)}</span>
              </div>
              <div className="bg-[#090e1a] p-2.5 rounded-lg border border-slate-800/80">
                <span className="text-[9px] font-sans text-slate-400 uppercase block">Dia 90</span>
                <span className="font-bold text-emerald-400">R$ {forwardPreviewData[3]?.efetivo.toFixed(2)}</span>
              </div>
              <div className="bg-[#090e1a] p-2.5 rounded-lg border border-slate-800/80">
                <span className="text-[9px] font-sans text-slate-400 uppercase block">Dia 150</span>
                <span className="font-bold text-amber-300">R$ {forwardPreviewData[5]?.efetivo.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          BLOCO 2: GIRO DE BAIA (FAUSTMANN) & PARÂMETROS CONECTADOS
          ================================================================ */}
      {section === 'turnover' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Custo de Oportunidade do Giro de Baia (R$/baia/ano)
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Antecipa o abate quando o ganho diário marginal cai abaixo do retorno diário esperado do próximo ciclo de engorda.
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-emerald-300 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={bayTurnoverConfig.enabled}
                  onChange={(e) =>
                    setBayTurnoverConfig(prev => ({ ...prev, enabled: e.target.checked }))
                  }
                  className="accent-emerald-500 w-4 h-4 cursor-pointer"
                />
                <span>Ativar Giro</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  Lucro Esperado do Próximo Lote (R$/ani/dia)
                </label>
                <input
                  type="number"
                  step="0.25"
                  min={0}
                  value={bayTurnoverConfig.dailyOpportunityCost}
                  onChange={(e) => {
                    setBayAutoSync(false);
                    setBayTurnoverConfig(prev => ({
                      ...prev,
                      dailyOpportunityCost: Math.max(0, Number(e.target.value) || 0)
                    }));
                  }}
                  className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono tabular-nums focus:border-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  Vazio Sanitário entre Lotes (dias)
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={bayTurnoverConfig.vazioSanitarioDias}
                  onChange={(e) => {
                    const vazio = Math.max(0, Number(e.target.value) || 0);
                    setBayTurnoverConfig(prev => ({
                      ...prev,
                      vazioSanitarioDias: vazio,
                      dailyOpportunityCost: bayAutoSync
                        ? computeAutoBayDailyOpportunity(inputs, { ...contract, basePrecoArroba: effectiveSpot }, vazio)
                        : prev.dailyOpportunityCost
                    }));
                  }}
                  className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono tabular-nums focus:border-emerald-500 outline-none"
                />
              </div>
            </div>

            <div className="bg-[#090e1a] p-3.5 rounded-lg border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <span className="text-[10px] font-bold text-teal-400 uppercase block">
                  Sugestão Automática pelos Parâmetros
                </span>
                <span className="text-slate-300 font-mono tabular-nums">
                  R$ {autoBaySuggested.toFixed(2)}/ani/dia ({(365 / Math.max(30, (inputs.tempoAlimentacao || 90) + bayTurnoverConfig.vazioSanitarioDias)).toFixed(2)} giros/ano)
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBayAutoSync(true);
                  setBayTurnoverConfig(prev => ({
                    ...prev,
                    dailyOpportunityCost: autoBaySuggested
                  }));
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-semibold text-[11px] cursor-pointer transition-colors shrink-0"
              >
                Usar Cálculo dos Parâmetros
              </button>
            </div>

            <div className="p-3 bg-[#060912] rounded-lg border border-slate-800/70 font-mono text-[11px] text-slate-300">
              Objetivo ajustado: max [ E[L(t)] − π_baia · t ] − λ · CVaR95(t)
              <span className="block text-[10px] font-sans text-slate-400 mt-1">
                Cada dia extra retendo o animal desconta R$ {bayTurnoverConfig.enabled ? bayTurnoverConfig.dailyOpportunityCost.toFixed(2) : '0.00'}/ani por ocupar a baia do próximo ciclo.
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 space-y-4">
            <div className="border-b border-slate-800/80 pb-3">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Conexão com Parâmetros, ITH & Bayesiano Individual
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Integra ao Ultrassom as variáveis climáticas, desvios-padrão, correlações, bonificações e créditos já configurados em Parâmetros/Risco.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="flex items-start gap-3 p-3 rounded-lg bg-[#090e1a] border border-slate-800/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useBayesianIndividual}
                  onChange={(e) => setUseBayesianIndividual(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4 mt-0.5 shrink-0 cursor-pointer"
                />
                <div className="flex-1">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Brain className="w-3.5 h-3.5 text-purple-400" />
                    Atualização Bayesiana Individual (GMD & RTU)
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Combina o prior da dieta com as pesagens e evolução de AOL/EGS de cada animal para separar cabeceira, padrão e fundo.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-lg bg-[#090e1a] border border-slate-800/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useUserRiskParams}
                  onChange={(e) => setUseUserRiskParams(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4 mt-0.5 shrink-0 cursor-pointer"
                />
                <div className="flex-1">
                  <span className="font-bold text-white block">
                    Usar Desvios e Correlações de Parâmetros/Risco
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5 font-mono tabular-nums">
                    σ_GMD={stochParams.sdGmd.toFixed(2)} • σ_@=R$ {stochParams.sdBoiGordo.toFixed(1)} • CV_Dieta={(stochParams.cvFeed * 100).toFixed(1)}% • σ_RC={stochParams.sdRc.toFixed(2)}pp
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-lg bg-[#090e1a] border border-slate-800/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useThermalStress}
                  onChange={(e) => setUseThermalStress(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4 mt-0.5 shrink-0 cursor-pointer"
                />
                <div className="flex-1">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                    Aplicar Estresse Térmico (ITH) sobre GMD & CMS
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    {thermalImpact.active
                      ? `${thermalImpact.statusClinico} (ITH ${thermalImpact.thi.toFixed(0)}): -${thermalImpact.gmdLossPerc.toFixed(1)}% GMD e -${thermalImpact.cmsLossPerc.toFixed(1)}% CMS`
                      : inputs.ativarEstresseTermico
                      ? 'Módulo climático desativado manualmente no Ultrassom.'
                      : 'Estresse térmico está desligado na aba Parâmetros.'}
                  </span>
                </div>
              </label>
            </div>

            {/* Créditos e Bônus herdados de Parâmetros */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-xs font-mono tabular-nums">
              <div className="bg-[#090e1a] p-2.5 rounded-lg border border-slate-800/80">
                <span className="text-[9px] font-sans text-slate-400 uppercase block">Bonif. Contrato</span>
                <span className="font-bold text-emerald-400">{(inputs.bonificacaoPerc || 0).toFixed(1)}%</span>
              </div>
              <div className="bg-[#090e1a] p-2.5 rounded-lg border border-slate-800/80">
                <span className="text-[9px] font-sans text-slate-400 uppercase block">Esterco / Ciclo</span>
                <span className="font-bold text-white">R$ {receitaEstercoTotal.toFixed(0)}</span>
              </div>
              <div className="bg-[#090e1a] p-2.5 rounded-lg border border-slate-800/80">
                <span className="text-[9px] font-sans text-slate-400 uppercase block">Carbono CO₂e</span>
                <span className="font-bold text-teal-300">R$ {(inputs.precoCreditoCarbono || 0).toFixed(0)}/t</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          BLOCO 3: EDITOR DE CONTRATO FRIGORÍFICO (FAROL, PCQ E IMF)
          ================================================================ */}
      {section === 'contract' && (
        <div className="space-y-4">
          <div className="bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Editor de Contrato Frigorífico & Grade de Carcaça
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Ajuste os gatilhos de peso (PCQ), acabamento (EGS) e marmoreio (IMF) da planta compradora.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CONTRACT_PRESETS.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleApplyContractPreset(p.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                      contract.id === p.id
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        : 'bg-[#090e1a] text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {p.nomeFrigorifico.split('(')[0].trim()}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <div className="lg:col-span-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  Nome do Protocolo / Frigorífico
                </label>
                <input
                  type="text"
                  value={contract.nomeFrigorifico}
                  onChange={(e) => setContract(prev => ({ ...prev, nomeFrigorifico: e.target.value }))}
                  className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Arroba Base (R$/@)</label>
                  <label className="flex items-center gap-1 text-[10px] text-teal-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={syncArrobaWithParams}
                      onChange={(e) => setSyncArrobaWithParams(e.target.checked)}
                      className="accent-emerald-500 w-3 h-3 cursor-pointer"
                    />
                    <span>Parâm.</span>
                  </label>
                </div>
                <input
                  type="number"
                  step="0.5"
                  disabled={syncArrobaWithParams}
                  value={effectiveSpot}
                  onChange={(e) =>
                    setContract(prev => ({ ...prev, basePrecoArroba: Math.max(80, Number(e.target.value) || 340) }))
                  }
                  className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono tabular-nums focus:border-emerald-500 outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  PCQ Mín / Máx (kg)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={150}
                    max={contract.pesoMaxCarcacaKg - 10}
                    value={contract.pesoMinCarcacaKg}
                    onChange={(e) =>
                      setContract(prev => ({ ...prev, pesoMinCarcacaKg: Math.max(150, Number(e.target.value) || 240) }))
                    }
                    className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-2 py-2 text-white font-mono text-center tabular-nums focus:border-emerald-500 outline-none"
                  />
                  <span className="text-slate-600">/</span>
                  <input
                    type="number"
                    min={contract.pesoMinCarcacaKg + 10}
                    max={500}
                    value={contract.pesoMaxCarcacaKg}
                    onChange={(e) =>
                      setContract(prev => ({ ...prev, pesoMaxCarcacaKg: Math.max(200, Number(e.target.value) || 360) }))
                    }
                    className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-2 py-2 text-white font-mono text-center tabular-nums focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  Deságio Fora Faixa (R$/@)
                </label>
                <input
                  type="number"
                  step="1"
                  min={0}
                  value={contract.desagioPesoFora}
                  onChange={(e) =>
                    setContract(prev => ({ ...prev, desagioPesoFora: Math.max(0, Number(e.target.value) || 0) }))
                  }
                  className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-rose-300 font-mono tabular-nums focus:border-emerald-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
              <div className="lg:col-span-8 overflow-x-auto rounded-xl border border-slate-800/80 bg-[#090e1a]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase tracking-wider">
                      <th className="p-2.5">Farol de Acabamento (EGS)</th>
                      <th className="p-2.5 text-right">Bônus (R$/@)</th>
                      <th className="p-2.5 text-right">Deságio (R$/@)</th>
                      <th className="p-2.5 text-right">Saldo Líquido</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {contract.gradeAcabamentoEGS.map(tier => {
                      const net = tier.bonificacaoMoeda - tier.penalizacaoMoeda;
                      return (
                        <tr key={tier.categoria}>
                          <td className="p-2.5 font-semibold text-slate-200">
                            {EGS_CATEGORY_LABELS[tier.categoria] || tier.categoria}
                          </td>
                          <td className="p-2.5 text-right">
                            <input
                              type="number"
                              step="1"
                              min={0}
                              value={tier.bonificacaoMoeda}
                              onChange={(e) =>
                                handleUpdateEgsTier(tier.categoria, 'bonificacaoMoeda', Number(e.target.value))
                              }
                              className="w-20 bg-[#060912] border border-slate-800 rounded px-2 py-1 text-right font-mono text-emerald-400 tabular-nums focus:border-emerald-500 outline-none"
                            />
                          </td>
                          <td className="p-2.5 text-right">
                            <input
                              type="number"
                              step="1"
                              min={0}
                              value={tier.penalizacaoMoeda}
                              onChange={(e) =>
                                handleUpdateEgsTier(tier.categoria, 'penalizacaoMoeda', Number(e.target.value))
                              }
                              className="w-20 bg-[#060912] border border-slate-800 rounded px-2 py-1 text-right font-mono text-rose-400 tabular-nums focus:border-emerald-500 outline-none"
                            />
                          </td>
                          <td className={`p-2.5 text-right font-mono font-bold tabular-nums ${net > 0 ? 'text-emerald-400' : net < 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                            {net >= 0 ? `+R$ ${net.toFixed(2)}` : `-R$ ${Math.abs(net).toFixed(2)}`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-4 bg-[#090e1a] p-4 rounded-xl border border-slate-800/80 space-y-3">
                <div>
                  <h4 className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                    Bonificação por Marmoreio (IMF)
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Prêmio adicional pago na arroba quando o animal atinge o percentual mínimo de gordura intramuscular.
                  </p>
                </div>
                <div className="space-y-2.5 text-xs">
                  {(contract.gradeMarmoreioIMF || []).map((tier, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2 bg-[#060912] p-2.5 rounded-lg border border-slate-800/80">
                      <span className="font-mono text-slate-200">
                        IMF ≥ {tier.imfMinPerc.toFixed(1)}%
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-500">+R$</span>
                        <input
                          type="number"
                          step="1"
                          min={0}
                          value={tier.bonificacaoMoeda}
                          onChange={(e) => handleUpdateImfTier(idx, Number(e.target.value))}
                          className="w-20 bg-[#090e1a] border border-slate-800 rounded px-2 py-1 text-right font-mono text-amber-300 font-bold tabular-nums focus:border-emerald-500 outline-none"
                        />
                        <span className="text-[10px] text-slate-500">/@</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-800/60 flex items-center gap-2 text-[11px] text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Faixa limpa de peso: {(contract.pesoMinCarcacaKg / 15).toFixed(1)}@ a {(contract.pesoMaxCarcacaKg / 15).toFixed(1)}@</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          BLOCO 4: MOTOR ESTOCÁSTICO (LHS + CÓPULA CONECTADA)
          ================================================================ */}
      {section === 'stochastic' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 space-y-4">
            <div className="border-b border-slate-800/80 pb-2.5">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Motor Estocástico (Amostragem Hipercubo Latino)
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Estratificação uniforme das 5 variáveis incertas via Iman-Conover com dispersão dinâmica e parâmetros do módulo de Risco.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase block">Iterações (N)</label>
                <div className="grid grid-cols-4 gap-1">
                  {[100, 500, 1000, 2500].map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setLhsIterations(val)}
                      className={`py-1.5 rounded-lg border font-mono text-[11px] cursor-pointer transition-colors ${
                        lhsIterations === val
                          ? 'bg-emerald-600 border-emerald-500 text-white font-bold'
                          : 'bg-[#090e1a] border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase block">Semente (Seed)</label>
                <input
                  type="number"
                  value={simSeed}
                  onChange={(e) => setSimSeed(Number(e.target.value))}
                  className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-1.5 text-white font-mono focus:border-emerald-500 outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Aversão (λ CVaR)</label>
                  <span className="font-mono text-emerald-400 font-bold tabular-nums">{lambdaAversao.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.50"
                  step="0.05"
                  value={lambdaAversao}
                  onChange={(e) => setLambdaAversao(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg appearance-none mt-2"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Tolerância Risco</label>
                  <span className="font-mono text-amber-300 font-bold tabular-nums">{(riskTolerance * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0.01"
                  max="0.30"
                  step="0.01"
                  value={riskTolerance}
                  onChange={(e) => setRiskTolerance(Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg appearance-none mt-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
              <div className="p-3 bg-[#090e1a] rounded-lg border border-slate-800/80 space-y-1">
                <span className="text-[10px] font-bold text-teal-400 uppercase">GMD & EGS Biológica</span>
                <p className="text-slate-300 font-mono text-[11px]">
                  Normal Truncada • σ_GMD_prior = {stochParams.sdGmd.toFixed(2)} kg/d • σ_EGS = ±8%
                </p>
                <span className="text-[10px] text-slate-400 block">
                  {useBayesianIndividual ? 'Com atualização Bayesiana individual nas pesagens/RTU.' : 'Usando prior do lote.'}
                </span>
              </div>
              <div className="p-3 bg-[#090e1a] rounded-lg border border-slate-800/80 space-y-1">
                <span className="text-[10px] font-bold text-teal-400 uppercase">Preço Arroba & Dieta</span>
                <p className="text-slate-300 font-mono text-[11px]">
                  Laplace (σ = R$ {stochParams.sdBoiGordo.toFixed(1)}/@) + LogNormal (CV {(stochParams.cvFeed * 100).toFixed(1)}%)
                </p>
                <span className="text-[10px] text-slate-400 block">
                  {futuresConfig.usarDifusaoTemporal ? 'Dispersão escalada por √(Δt/T_ref) e reduzida pelo hedge.' : 'Dispersão constante no horizonte.'}
                </span>
              </div>
              <div className="p-3 bg-[#090e1a] rounded-lg border border-slate-800/80 space-y-1 sm:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold text-teal-400 uppercase">Rendimento de Carcaça</span>
                  <p className="text-slate-300 font-mono text-[11px]">
                    Beta(12,12) centrada em {inputs.rendimentoCarcaca.toFixed(1)}% com σ = {stochParams.sdRc.toFixed(2)} pp
                  </p>
                </div>
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Info className="w-3 h-3 text-teal-400" />
                  {useUserRiskParams ? 'Sincronizado com Parâmetros/Risco' : 'Padrão interno'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 space-y-4">
            <div className="border-b border-slate-800/80 pb-2.5">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Estrutura de Cópula</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Define como choques extremos acontecem juntos.</p>
            </div>

            <div className="space-y-2 text-xs">
              {(
                [
                  { id: 'clayton', title: 'Cópula de Clayton (Recomendada)', desc: 'Captura quedas simultâneas na cauda inferior (estresse derrubando GMD, RC e EGS juntos).' },
                  { id: 'gaussian', title: 'Cópula Gaussiana (Cholesky 5×5)', desc: 'Aplica integralmente a matriz de correlações configurada em Parâmetros/Risco.' },
                  { id: 'independent', title: 'Independente (Sem Cópula)', desc: 'Amostragem LHS pura sem dependência entre dimensões.' }
                ] as const
              ).map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCopulaType(opt.id)}
                  className={`w-full text-left p-3 rounded-lg border cursor-pointer transition-colors space-y-1 ${
                    copulaType === opt.id
                      ? 'bg-purple-500/10 border-purple-500/40 text-white'
                      : 'bg-[#090e1a] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="font-bold block text-[11px]">{opt.title}</span>
                  <span className="text-[10px] text-slate-400 block leading-snug">{opt.desc}</span>
                </button>
              ))}
            </div>

            <div className="space-y-1.5 text-[11px] font-mono pt-1 border-t border-slate-800/80 tabular-nums">
              <div className="flex justify-between text-slate-400">
                <span>GMD ↔ Rendimento (RC)</span>
                <span className="text-emerald-400">{copulaType === 'independent' ? '0.00' : corr[0][3].toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>GMD ↔ Acabamento (EGS)</span>
                <span className="text-emerald-400">{copulaType === 'independent' ? '0.00' : corr[0][4].toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Arroba ↔ Concentrado</span>
                <span className="text-amber-300">{copulaType === 'independent' ? '0.00' : corr[1][2].toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>GMD ↔ Arroba</span>
                <span className="text-slate-300">{copulaType === 'independent' ? '0.00' : corr[0][1].toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
