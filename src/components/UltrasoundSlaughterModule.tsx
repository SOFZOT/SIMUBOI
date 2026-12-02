import React, { useState, useMemo, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import {
  Scale,
  Target,
  Clock,
  AlertCircle,
  RefreshCw,
  Plus,
  Trash2,
  Download,
  Save,
  Pencil,
  Eye,
  Search,
  Sliders,
  AlertTriangle,
  CheckCircle2,
  FileText,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  AreaChart,
  Area,
  LineChart,
  Line,
  ComposedChart,
  ReferenceLine,
  ScatterChart,
  Scatter,
  Label,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { SimulationInputs, SavedDiet, DietOptimizationResult, MarketPrice } from '../types';
import {
  RTUAnimal,
  RTUExam,
  RTUContractRule,
  RTUSlaughterResult,
  RTUModelCalibration,
  RTUAuditRecord,
  CopulaType,
  RTUFuturesConfig,
  RTUBayTurnoverConfig,
  RTUAdvancedDecisionConfig,
  DEFAULT_CONTRACT_RULE,
  projectAnimalGrowth,
  runLHSUltrasoundSimulation,
  runLHSLotSimulation,
  runModelCalibration,
  getNASEMBreedParameters,
  computeDynamicCarcassYield,
  computeBlandAltmanMetrics,
  getSlaughterEgsValue,
  selectOptimalSlaughterDays,
  buildDefaultFuturesCurve,
  computeAutoBayDailyOpportunity,
  estimateIndividualBayesianProfile,
  resolveArrobaAtDay
} from '../services/ultrasoundSlaughterService';
import { RecommendationDriversCard } from './RecommendationDriversCard';
import { UltrasoundDecisionConfigPanel } from './UltrasoundDecisionConfigPanel';

// ============================================================================
// SEED INICIAL DE ANIMAIS COM EXAMES DE ULTRASSOM
// ============================================================================

const INITIAL_ANIMALS_SEED: RTUAnimal[] = [
  {
    id: 'RFID-1001',
    loteId: 'LOTE-A',
    raca: 'nelore',
    sexo: 'macho',
    frameSize: 'medio',
    pesoEntrada: 360,
    dataEntrada: '2026-04-10',
    exames: [
      { id: 'ex-1', diaDeCocho: 15, dataExame: '2026-04-25', aol: 54.2, egs: 1.4, imf: 1.1, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 382 },
      { id: 'ex-2', diaDeCocho: 45, dataExame: '2026-05-25', aol: 68.4, egs: 2.5, imf: 1.8, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 426 },
      { id: 'ex-3', diaDeCocho: 75, dataExame: '2026-06-24', aol: 82.1, egs: 4.2, imf: 2.3, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 470 }
    ]
  },
  {
    id: 'RFID-1002',
    loteId: 'LOTE-B',
    raca: 'cruzamento',
    sexo: 'macho',
    frameSize: 'grande',
    pesoEntrada: 380,
    dataEntrada: '2026-04-10',
    exames: [
      { id: 'ex-4', diaDeCocho: 15, dataExame: '2026-04-25', aol: 58.0, egs: 1.6, imf: 1.4, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 405 },
      { id: 'ex-5', diaDeCocho: 45, dataExame: '2026-05-25', aol: 72.1, egs: 3.1, imf: 2.2, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 455 },
      { id: 'ex-6', diaDeCocho: 75, dataExame: '2026-06-24', aol: 89.4, egs: 5.6, imf: 2.9, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 505 }
    ]
  },
  {
    id: 'RFID-1003',
    loteId: 'LOTE-A',
    raca: 'nelore',
    sexo: 'macho',
    frameSize: 'pequeno',
    pesoEntrada: 340,
    dataEntrada: '2026-04-10',
    exames: [
      { id: 'ex-7', diaDeCocho: 15, dataExame: '2026-04-25', aol: 49.5, egs: 1.2, imf: 1.0, tecnicoId: 'Dra. Ana', equipamentoId: 'Exago-Pad', peso: 361 },
      { id: 'ex-8', diaDeCocho: 45, dataExame: '2026-05-25', aol: 61.2, egs: 2.2, imf: 1.5, tecnicoId: 'Dra. Ana', equipamentoId: 'Exago-Pad', peso: 402 },
      { id: 'ex-9', diaDeCocho: 75, dataExame: '2026-06-24', aol: 71.8, egs: 3.4, imf: 2.0, tecnicoId: 'Dra. Ana', equipamentoId: 'Exago-Pad', peso: 444 }
    ]
  },
  {
    id: 'RFID-1004',
    loteId: 'LOTE-B',
    raca: 'holandes',
    sexo: 'macho',
    frameSize: 'grande',
    pesoEntrada: 350,
    dataEntrada: '2026-04-10',
    exames: [
      { id: 'ex-10', diaDeCocho: 15, dataExame: '2026-04-25', aol: 45.1, egs: 0.8, imf: 0.9, tecnicoId: 'Dra. Ana', equipamentoId: 'Exago-Pad', peso: 371 },
      { id: 'ex-11', diaDeCocho: 45, dataExame: '2026-05-25', aol: 55.4, egs: 1.5, imf: 1.2, tecnicoId: 'Dra. Ana', equipamentoId: 'Exago-Pad', peso: 412 },
      { id: 'ex-12', diaDeCocho: 75, dataExame: '2026-06-24', aol: 66.2, egs: 2.4, imf: 1.7, tecnicoId: 'Dra. Ana', equipamentoId: 'Exago-Pad', peso: 453 }
    ]
  },
  {
    id: 'RFID-1005',
    loteId: 'LOTE-A',
    raca: 'nelore',
    sexo: 'inteiro',
    frameSize: 'medio',
    pesoEntrada: 370,
    dataEntrada: '2026-04-10',
    exames: [
      { id: 'ex-13', diaDeCocho: 15, dataExame: '2026-04-25', aol: 53.0, egs: 1.3, imf: 1.1, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 392 },
      { id: 'ex-14', diaDeCocho: 45, dataExame: '2026-05-25', aol: 69.5, egs: 2.6, imf: 1.9, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 436 },
      { id: 'ex-15', diaDeCocho: 75, dataExame: '2026-06-24', aol: 81.3, egs: 3.8, imf: 2.2, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 480 }
    ],
    abateReal: {
      animalId: 'RFID-1005',
      dataAbate: '2026-06-30',
      pesoCarcacaQuenteReal: 254.5,
      egsFrigorifico: '3_mediana',
      imfFrigorificoPerc: 2.1,
      pHReal: 5.5,
      precoEfetivoPago: 345.0,
      receitaLiquidaReal: 5853.5,
      egsRealMm: 4.0,
      diasDeCocho: 81
    }
  },
  {
    id: 'RFID-1006',
    loteId: 'LOTE-B',
    raca: 'cruzamento',
    sexo: 'macho',
    frameSize: 'medio',
    pesoEntrada: 395,
    dataEntrada: '2026-04-10',
    exames: [
      { id: 'ex-16', diaDeCocho: 15, dataExame: '2026-04-25', aol: 61.0, egs: 1.8, imf: 1.5, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 420 },
      { id: 'ex-17', diaDeCocho: 45, dataExame: '2026-05-25', aol: 75.4, egs: 3.5, imf: 2.4, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 470 },
      { id: 'ex-18', diaDeCocho: 75, dataExame: '2026-06-24', aol: 91.2, egs: 5.9, imf: 3.2, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 520 }
    ]
  },
  {
    id: 'RFID-1007',
    loteId: 'LOTE-C',
    raca: 'nelore',
    sexo: 'femea',
    frameSize: 'medio',
    pesoEntrada: 330,
    dataEntrada: '2026-04-10',
    exames: [
      { id: 'ex-19', diaDeCocho: 15, dataExame: '2026-04-25', aol: 47.8, egs: 1.5, imf: 1.2, tecnicoId: 'Dra. Ana', equipamentoId: 'Exago-Pad', peso: 351 },
      { id: 'ex-20', diaDeCocho: 45, dataExame: '2026-05-25', aol: 58.9, egs: 2.8, imf: 1.9, tecnicoId: 'Dra. Ana', equipamentoId: 'Exago-Pad', peso: 393 },
      { id: 'ex-21', diaDeCocho: 75, dataExame: '2026-06-24', aol: 69.4, egs: 4.1, imf: 2.5, tecnicoId: 'Dra. Ana', equipamentoId: 'Exago-Pad', peso: 435 }
    ]
  },
  {
    id: 'RFID-1008',
    loteId: 'LOTE-C',
    raca: 'cruzamento',
    sexo: 'macho',
    frameSize: 'grande',
    pesoEntrada: 405,
    dataEntrada: '2026-04-10',
    exames: [
      { id: 'ex-22', diaDeCocho: 15, dataExame: '2026-04-25', aol: 62.1, egs: 1.7, imf: 1.6, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 431 },
      { id: 'ex-23', diaDeCocho: 45, dataExame: '2026-05-25', aol: 79.5, egs: 3.3, imf: 2.5, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 483 },
      { id: 'ex-24', diaDeCocho: 75, dataExame: '2026-06-24', aol: 94.8, egs: 5.8, imf: 3.4, tecnicoId: 'Dr. Roberto', equipamentoId: 'Aloka-500', peso: 535 }
    ]
  }
];

interface UltrasoundSlaughterModuleProps {
  inputs: SimulationInputs;
  savedDiets?: SavedDiet[];
  dietResult?: DietOptimizationResult | null;
  subTab?: 'recommendations' | 'animal' | 'lote' | 'manejo' | 'simulation' | 'calibration' | 'new_exam';
  setSubTab?: (tab: 'recommendations' | 'animal' | 'lote' | 'manejo' | 'simulation' | 'calibration' | 'new_exam') => void;
  marketPrices?: MarketPrice[];
}

export const TooltipHelp: React.FC<{
  text: string;
  children: React.ReactNode;
  className?: string;
  placement?: 'top' | 'bottom';
}> = ({ text, children, className, placement = 'top' }) => {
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
        className={`${popupClasses} w-52 p-2.5 bg-[#0b0f19] text-slate-200 text-[10px] font-normal leading-normal rounded-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 z-[999999] shadow-2xl border border-slate-800 text-center`}
      >
        {text}
        <div className={arrowClasses}></div>
      </div>
    </div>
  );
};

export interface LotState {
  id: string;
  name: string;
  description: string;
  dataInicioConfinamento: string;
  dataMensuracao: string;
  operador: string;
  marcaEquipamento: string;
  gmdMedioAlvo: number;
  dietaNome: string;
}

const EGS_BADGE_MAP: Record<string, { label: string; cls: string }> = {
  '1_ausente': { label: 'Ausente (<1 mm)', cls: 'text-rose-400 bg-rose-500/10 border-rose-500/20' },
  '2_escassa': { label: 'Escassa (1–3 mm)', cls: 'text-amber-300 bg-amber-500/10 border-amber-500/20' },
  '3_mediana': { label: 'Mediana (3–6 mm)', cls: 'text-sky-300 bg-sky-500/10 border-sky-500/20' },
  '4_uniforme': { label: 'Uniforme (6–10 mm)', cls: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20' },
  '5_excessiva': { label: 'Excessiva (>10 mm)', cls: 'text-purple-300 bg-purple-500/10 border-purple-500/20' }
};

function findNearestByDay<T extends { dia: number }>(arr: T[], targetDay: number): T | undefined {
  if (!arr || arr.length === 0) return undefined;
  return arr.reduce((best, curr) =>
    Math.abs(curr.dia - targetDay) < Math.abs(best.dia - targetDay) ? curr : best
  );
}

export const UltrasoundSlaughterModule: React.FC<UltrasoundSlaughterModuleProps> = ({
  inputs,
  savedDiets: propSavedDiets,
  dietResult,
  subTab: propSubTab,
  setSubTab: propSetSubTab,
  marketPrices
}) => {
  const [internalSubTab, setInternalSubTab] = useState<'recommendations' | 'animal' | 'lote' | 'manejo' | 'simulation' | 'calibration' | 'new_exam'>('recommendations');
  const subTab = propSubTab !== undefined ? propSubTab : internalSubTab;
  const setSubTab = propSetSubTab !== undefined ? propSetSubTab : setInternalSubTab;
  const [selectedLotId, setSelectedLotId] = useState<string>('LOTE-A');

  const [userTargetWeight, setUserTargetWeight] = useState<number>(() => inputs.pesoVivoFinal || 520);
  useEffect(() => {
    if (inputs.pesoVivoFinal) {
      setUserTargetWeight(inputs.pesoVivoFinal);
    }
  }, [inputs.pesoVivoFinal]);

  const [lots, setLots] = useState<LotState[]>(() => {
    const saved = localStorage.getItem('simuboi_rtu_lots');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // ignore corrupted storage
      }
    }
    return [
      { id: 'LOTE-A', name: 'Lote A - Nelore Tropical', description: 'Nelore puro sob terminação tropical em cocho', dataInicioConfinamento: '2026-04-10', dataMensuracao: '2026-06-24', operador: 'Dr. Roberto', marcaEquipamento: 'Aloka-500', gmdMedioAlvo: 1.45, dietaNome: 'Ração Terminação Tropical 18%' },
      { id: 'LOTE-B', name: 'Lote B - Cruzamento Precoce', description: 'F1 Angus-Nelore de alta conversão alimentar', dataInicioConfinamento: '2026-04-12', dataMensuracao: '2026-06-26', operador: 'Dra. Sandra', marcaEquipamento: 'Exago-Pad', gmdMedioAlvo: 1.62, dietaNome: 'Ração Super Carga Energética' },
      { id: 'LOTE-C', name: 'Lote C - Angus Especial', description: 'Angus selecionado com alto potencial de marmoreio', dataInicioConfinamento: '2026-04-15', dataMensuracao: '2026-06-28', operador: 'Dr. Roberto', marcaEquipamento: 'Aloka-500', gmdMedioAlvo: 1.55, dietaNome: 'Ração Especial Marmoreio Prime' }
    ];
  });

  useEffect(() => {
    localStorage.setItem('simuboi_rtu_lots', JSON.stringify(lots));
  }, [lots]);

  const [animals, setAnimals] = useState<RTUAnimal[]>(() => {
    let loaded: RTUAnimal[] = INITIAL_ANIMALS_SEED;
    const saved = localStorage.getItem('simuboi_rtu_animals');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) loaded = parsed;
      } catch {
        // ignore corrupted storage
      }
    }
    return loaded.map(animal => {
      const updated = { ...animal };
      if (!updated.loteId) {
        if (['RFID-1001', 'RFID-1003', 'RFID-1005'].includes(updated.id)) updated.loteId = 'LOTE-A';
        else if (['RFID-1002', 'RFID-1004', 'RFID-1006'].includes(updated.id)) updated.loteId = 'LOTE-B';
        else updated.loteId = 'LOTE-C';
      }
      if (updated.isAmostra === undefined) {
        updated.isAmostra = ['RFID-1001', 'RFID-1002', 'RFID-1007'].includes(updated.id);
      }
      if (updated.id === 'RFID-1005' && !updated.abateReal) {
        updated.abateReal = INITIAL_ANIMALS_SEED.find(a => a.id === 'RFID-1005')?.abateReal;
      }
      updated.exames = [...(updated.exames || [])].sort((a, b) => a.diaDeCocho - b.diaDeCocho);
      return updated;
    });
  });

  useEffect(() => {
    localStorage.setItem('simuboi_rtu_animals', JSON.stringify(animals));
  }, [animals]);

  const filteredAnimals = useMemo(() => animals.filter(a => a.loteId === selectedLotId), [animals, selectedLotId]);

  // Estados para inserção de exame
  const [isAddingExam, setIsAddingExam] = useState(false);
  const [examAnimalId, setExamAnimalId] = useState('');
  const [examDia, setExamDia] = useState(90);
  const [examAol, setExamAol] = useState(85.0);
  const [examEgs, setExamEgs] = useState(4.5);
  const [examImf, setExamImf] = useState(2.4);
  const [examPeso, setExamPeso] = useState(520);
  const [examTecnico, setExamTecnico] = useState('Dr. Roberto');
  const [examEquipamento, setExamEquipamento] = useState('Aloka-500');

  const [contract, setContract] = useState<RTUContractRule>(() => ({
    ...DEFAULT_CONTRACT_RULE,
    basePrecoArroba: inputs.precoBoiGordo || DEFAULT_CONTRACT_RULE.basePrecoArroba
  }));
  const [syncArrobaWithParams, setSyncArrobaWithParams] = useState<boolean>(true);

  const [futuresConfig, setFuturesConfig] = useState<RTUFuturesConfig>(() => {
    const spot = inputs.precoBoiGordo || DEFAULT_CONTRACT_RULE.basePrecoArroba;
    return {
      enabled: false,
      mode: 'curve',
      baseRegionalDiff: 0,
      hedgeRatioPerc: 0,
      hedgePriceArroba: spot,
      curvaMensal: buildDefaultFuturesCurve(spot),
      tendenciaSazonalMensalPerc: 0.6,
      usarDifusaoTemporal: true
    };
  });

  const [bayAutoSync, setBayAutoSync] = useState<boolean>(true);
  const [bayTurnoverConfig, setBayTurnoverConfig] = useState<RTUBayTurnoverConfig>(() => ({
    enabled: true,
    dailyOpportunityCost: computeAutoBayDailyOpportunity(inputs, DEFAULT_CONTRACT_RULE, 6),
    vazioSanitarioDias: 6
  }));

  const [useBayesianIndividual, setUseBayesianIndividual] = useState<boolean>(true);
  const [useUserRiskParams, setUseUserRiskParams] = useState<boolean>(true);
  const [useThermalStress, setUseThermalStress] = useState<boolean>(true);

  const [selectedAnimalId, setSelectedAnimalId] = useState<string>('RFID-1001');

  useEffect(() => {
    if (filteredAnimals.length > 0) {
      if (!filteredAnimals.some(a => a.id === selectedAnimalId)) {
        setSelectedAnimalId(filteredAnimals[0].id);
      }
      if (!filteredAnimals.some(a => a.id === examAnimalId)) {
        setExamAnimalId(filteredAnimals[0].id);
      }
    } else {
      setExamAnimalId('');
    }
  }, [selectedLotId, filteredAnimals, selectedAnimalId, examAnimalId]);

  const selectedExamAnimal = useMemo(
    () => filteredAnimals.find(a => a.id === examAnimalId) || filteredAnimals[0],
    [filteredAnimals, examAnimalId]
  );

  // Configurações do motor estocástico LHS
  const [riskTolerance, setRiskTolerance] = useState<number>(0.10);
  const [lhsIterations, setLhsIterations] = useState<number>(500);
  const [simSeed, setSimSeed] = useState<number>(42);
  const [copulaType, setCopulaType] = useState<CopulaType>('clayton');
  const [lambdaAversao, setLambdaAversao] = useState<number>(0.20);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Calibração
  const [calibration, setCalibration] = useState<RTUModelCalibration>({
    version: 'Base NASEM 2016 (1.00x)',
    multiplierGmd: 1.00,
    multiplierEgs: 1.00,
    multiplierRendimento: 1.00,
    multiplierAol: 1.00,
    multiplierImf: 1.00,
    maeCarcaca: 0,
    rmseEgs: 0,
    biasGeral: 0,
    driftDetected: false
  });

  const [auditLogs, setAuditLogs] = useState<RTUAuditRecord[]>([]);
  const [needsCalibration, setNeedsCalibration] = useState<boolean>(false);
  const [isLotCalibratorOpen, setIsLotCalibratorOpen] = useState<boolean>(false);
  const [lotAolMultiplier, setLotAolMultiplier] = useState<number>(1.00);
  const [lotEgsMultiplier, setLotEgsMultiplier] = useState<number>(1.00);
  const [lotImfMultiplier, setLotImfMultiplier] = useState<number>(1.00);
  const [lotGmdMultiplier, setLotGmdMultiplier] = useState<number>(1.00);

  // Cadastro de animal
  const [newAnimalId, setNewAnimalId] = useState('');
  const [newAnimalRaca, setNewAnimalRaca] = useState<'nelore' | 'cruzamento' | 'holandes'>('nelore');
  const [newAnimalSexo, setNewAnimalSexo] = useState<'macho' | 'femea' | 'inteiro'>('macho');
  const [newAnimalFrame, setNewAnimalFrame] = useState<'pequeno' | 'medio' | 'grande'>('medio');
  const [newAnimalPesoEntrada, setNewAnimalPesoEntrada] = useState(350);
  const [newAnimalIsAmostra, setNewAnimalIsAmostra] = useState(false);
  const [editingAnimalId, setEditingAnimalId] = useState<string | null>(null);
  const [selectedReadinessGroup, setSelectedReadinessGroup] = useState<string | null>(null);
  const [selectedCurveFocus, setSelectedCurveFocus] = useState<'all' | 'egs' | 'aol' | 'imf' | 'maturity'>('all');
  const [threshold1, setThreshold1] = useState(75);
  const [threshold2, setThreshold2] = useState(90);
  const [threshold3, setThreshold3] = useState(120);
  const [selectedLotsForComparison, setSelectedLotsForComparison] = useState<string[]>(['LOTE-A', 'LOTE-B', 'LOTE-C']);

  // Romaneio / Carcaça real
  const [autoCalibrate, setAutoCalibrate] = useState<boolean>(true);
  const [isCarcassModalOpen, setIsCarcassModalOpen] = useState<boolean>(false);
  const [carcassAnimalId, setCarcassAnimalId] = useState<string>('');
  const [carcassPesoReal, setCarcassPesoReal] = useState<number>(260);
  const [carcassEgsReal, setCarcassEgsReal] = useState<number>(4.8);
  const [carcassImfReal, setCarcassImfReal] = useState<number>(2.5);
  const [carcassPhReal, setCarcassPhReal] = useState<number>(5.6);
  const [carcassDiasCocho, setCarcassDiasCocho] = useState<number>(100);
  const [editingCarcassAnimalId, setEditingCarcassAnimalId] = useState<string | null>(null);

  // Novo Lote / Editar Lote
  const [isNewLotModalOpen, setIsNewLotModalOpen] = useState(false);
  const [newLotId, setNewLotId] = useState('');
  const [newLotName, setNewLotName] = useState('');
  const [newLotDesc, setNewLotDesc] = useState('');
  const [newLotInicio, setNewLotInicio] = useState('2026-07-12');
  const [newLotMensuracao, setNewLotMensuracao] = useState('2026-09-20');
  const [newLotOperador, setNewLotOperador] = useState('Dr. Roberto');
  const [newLotEquipamento, setNewLotEquipamento] = useState('Aloka-500');
  const [newLotGmd, setNewLotGmd] = useState(1.5);
  const [newLotDieta, setNewLotDieta] = useState('Ração Terminação');

  const [isEditLotModalOpen, setIsEditLotModalOpen] = useState(false);
  const [editLotName, setEditLotName] = useState('');
  const [editLotDesc, setEditLotDesc] = useState('');
  const [editLotInicio, setEditLotInicio] = useState('');
  const [editLotMensuracao, setEditLotMensuracao] = useState('');
  const [editLotOperador, setEditLotOperador] = useState('');
  const [editLotEquipamento, setEditLotEquipamento] = useState('');
  const [editLotGmd, setEditLotGmd] = useState(1.5);
  const [editLotDieta, setEditLotDieta] = useState('');

  // Toasts e Confirmações In-App
  const [rtuToasts, setRtuToasts] = useState<{ id: string; message: string; type: 'success' | 'error' | 'info' | 'warning' }[]>([]);
  const showRtuToast = (message: string, type: 'success' | 'error' | 'info' | 'warning' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setRtuToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setRtuToasts(prev => prev.filter(t => t.id !== id));
    }, 5500);
  };
  const [rtuConfirmConfig, setRtuConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // Dietas salvas
  const [savedDiets, setSavedDiets] = useState<SavedDiet[]>([]);
  useEffect(() => {
    const saved = localStorage.getItem('simuboi_saved_diets');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setSavedDiets(parsed);
      } catch {
        // ignore
      }
    }
  }, []);

  const finalSavedDiets = useMemo(
    () => (propSavedDiets && propSavedDiets.length > 0 ? propSavedDiets : savedDiets),
    [propSavedDiets, savedDiets]
  );

  const availableDiets = useMemo(() => {
    const list: { name: string; gmd: number; isCustom: boolean; isDraft?: boolean }[] = [];
    if (dietResult) {
      list.push({
        name: 'Dieta Ativa Formulada (Rascunho)',
        gmd: dietResult.predictedGmd || 1.5,
        isCustom: true,
        isDraft: true
      });
    }
    finalSavedDiets.forEach(d => {
      list.push({
        name: d.name,
        gmd: d.result?.predictedGmd || d.animalProfile?.gmd || 1.5,
        isCustom: true
      });
    });

    const defaults = [
      { name: 'Ração Terminação Tropical 18%', gmd: 1.45, isCustom: false },
      { name: 'Ração Super Carga Energética', gmd: 1.62, isCustom: false },
      { name: 'Ração Especial Marmoreio Prime', gmd: 1.55, isCustom: false },
      { name: 'Ração Terminação Padrão', gmd: 1.50, isCustom: false }
    ];
    const seen = new Set(list.map(c => c.name.toLowerCase()));
    defaults.forEach(d => {
      if (!seen.has(d.name.toLowerCase())) list.push(d);
    });
    return list;
  }, [finalSavedDiets, dietResult]);

  // Contrato sincronizado com preço atual do boi gordo dos parâmetros (quando toggle ativo)
  const activeContract = useMemo<RTUContractRule>(() => ({
    ...contract,
    basePrecoArroba: syncArrobaWithParams && inputs.precoBoiGordo > 0
      ? inputs.precoBoiGordo
      : contract.basePrecoArroba
  }), [contract, syncArrobaWithParams, inputs.precoBoiGordo]);

  const activeLot = useMemo(() => lots.find(l => l.id === selectedLotId) || lots[0], [lots, selectedLotId]);

  const connectedDiet = useMemo(() => {
    if (activeLot.dietaNome === 'Dieta Ativa Formulada (Rascunho)' && dietResult) {
      return { name: 'Dieta Ativa Formulada (Rascunho)', result: dietResult, isCustom: true };
    }
    const saved = finalSavedDiets.find(d => d.name === activeLot.dietaNome);
    if (saved) return { name: saved.name, result: saved.result, isCustom: true };
    return null;
  }, [finalSavedDiets, dietResult, activeLot.dietaNome]);

  // Preserva CMS e custo da dieta conectada mantendo preço de concentrado > 0 para estocástica LHS
  const connectedInputs = useMemo<SimulationInputs>(() => {
    const baseGmd = activeLot.gmdMedioAlvo > 0 ? activeLot.gmdMedioAlvo : inputs.gmd;
    if (!connectedDiet || !connectedDiet.result) {
      return {
        ...inputs,
        gmd: baseGmd
      };
    }

    const dietGmd = connectedDiet.result.predictedGmd || baseGmd;
    const dietCms = Math.max(0.1, connectedDiet.result.cms || (inputs.cmsVolumoso + inputs.cmsConcentrado));
    const dietCostMS = Math.max(0.1, connectedDiet.result.totalCost || inputs.precoConcentrado || 1.5);

    return {
      ...inputs,
      gmd: dietGmd,
      cmsVolumoso: dietCms * 0.35,
      cmsConcentrado: dietCms * 0.65,
      precoVolumoso: dietCostMS,
      precoConcentrado: dietCostMS,
      dietaNome: activeLot.dietaNome
    };
  }, [inputs, connectedDiet, activeLot.dietaNome, activeLot.gmdMedioAlvo]);

  const effectiveBayDailyOpportunity = useMemo(() => {
    if (!bayTurnoverConfig.enabled) return 0;
    if (bayAutoSync) {
      return computeAutoBayDailyOpportunity(connectedInputs, activeContract, bayTurnoverConfig.vazioSanitarioDias);
    }
    return Math.max(0, bayTurnoverConfig.dailyOpportunityCost || 0);
  }, [bayTurnoverConfig, bayAutoSync, connectedInputs, activeContract]);

  const effectiveBayTurnover = useMemo<RTUBayTurnoverConfig>(() => ({
    ...bayTurnoverConfig,
    dailyOpportunityCost: bayAutoSync
      ? computeAutoBayDailyOpportunity(connectedInputs, activeContract, bayTurnoverConfig.vazioSanitarioDias)
      : bayTurnoverConfig.dailyOpportunityCost
  }), [bayTurnoverConfig, bayAutoSync, connectedInputs, activeContract]);

  const advancedConfig = useMemo<RTUAdvancedDecisionConfig>(() => ({
    futures: futuresConfig,
    bayTurnover: effectiveBayTurnover,
    useBayesianIndividual,
    useUserRiskParams,
    useThermalStress
  }), [futuresConfig, effectiveBayTurnover, useBayesianIndividual, useUserRiskParams, useThermalStress]);

  // Calibração inicial se houver abates reais cadastrados
  useEffect(() => {
    const animaisComAbate = animals.filter(a => a.abateReal !== undefined);
    if (animaisComAbate.length > 0 && autoCalibrate) {
      const dadosAbateReais = animaisComAbate.map(a => ({
        animalId: a.id,
        pesoCarcacaQuenteReal: a.abateReal!.pesoCarcacaQuenteReal,
        egsRealMm: getSlaughterEgsValue(a.abateReal!),
        diasDeCocho: a.abateReal!.diasDeCocho ?? 100
      }));
      const calibrated = runModelCalibration(dadosAbateReais, animals, connectedInputs, activeContract);
      setCalibration(calibrated);
      setNeedsCalibration(false);
    }
  }, []);

  const maxExamDiaLote = useMemo(() => {
    let maxDia = 0;
    filteredAnimals.forEach(a => {
      a.exames.forEach(ex => {
        if (ex.diaDeCocho > maxDia) maxDia = ex.diaDeCocho;
      });
    });
    return maxDia;
  }, [filteredAnimals]);

  const selectedAnimal = useMemo(
    () => filteredAnimals.find(a => a.id === selectedAnimalId) || filteredAnimals[0],
    [filteredAnimals, selectedAnimalId]
  );

  const maxExamDiaAnimal = useMemo(() => {
    if (!selectedAnimal || !selectedAnimal.exames || selectedAnimal.exames.length === 0) return 0;
    return Math.max(...selectedAnimal.exames.map(ex => ex.diaDeCocho));
  }, [selectedAnimal]);

  const selectedAnimalBayesianProfile = useMemo(() => {
    if (!selectedAnimal || !useBayesianIndividual) return undefined;
    return estimateIndividualBayesianProfile(selectedAnimal, connectedInputs.gmd, connectedInputs, calibration, useThermalStress);
  }, [selectedAnimal, useBayesianIndividual, connectedInputs, calibration, useThermalStress]);

  const selectedAnimalProjection = useMemo(() => {
    if (!selectedAnimal) return [];
    const horizon = Math.max(150, Math.ceil((maxExamDiaAnimal + 45) / 5) * 5);
    return projectAnimalGrowth(
      selectedAnimal,
      connectedInputs,
      activeContract,
      calibration,
      horizon,
      undefined,
      undefined,
      advancedConfig
    );
  }, [selectedAnimal, maxExamDiaAnimal, connectedInputs, activeContract, calibration, advancedConfig]);

  const animalRealWeights = useMemo(() => {
    if (!selectedAnimal) return [];
    const points: { dia: number; pesoReal: number }[] = [{ dia: 0, pesoReal: selectedAnimal.pesoEntrada }];
    selectedAnimal.exames.forEach(ex => {
      if (ex.peso !== undefined && ex.peso > 0) {
        points.push({ dia: ex.diaDeCocho, pesoReal: ex.peso });
      }
    });
    return points.sort((a, b) => a.dia - b.dia);
  }, [selectedAnimal]);

  const selectedAnimalLHS = useMemo(() => {
    if (!selectedAnimal) return null;
    return runLHSUltrasoundSimulation(selectedAnimal, connectedInputs, activeContract, calibration, {
      N: lhsIterations,
      seed: simSeed,
      errorTolerance: riskTolerance,
      copulaType,
      lambdaAversao,
      advancedConfig
    });
  }, [selectedAnimal, connectedInputs, activeContract, calibration, lhsIterations, simSeed, riskTolerance, copulaType, lambdaAversao, advancedConfig]);

  const processedAnimalProjection = useMemo(() => {
    if (!selectedAnimalProjection) return [];
    return selectedAnimalProjection.map(item => {
      const isReal = item.dia <= maxExamDiaAnimal;
      const isEst = item.dia >= maxExamDiaAnimal;
      const realPt = animalRealWeights.find(pt => Math.abs(pt.dia - item.dia) < 2.5);
      const hasExam = selectedAnimal?.exames?.find(ex => Math.abs(ex.diaDeCocho - item.dia) < 2.5);

      const egs_exame = hasExam ? Math.max(0.2, hasExam.egs) * calibration.multiplierEgs : null;
      const aol_exame = hasExam ? Math.max(20, hasExam.aol) * (calibration.multiplierAol ?? 1.0) : null;
      const imf_exame = hasExam ? hasExam.imf * (calibration.multiplierImf ?? 1.0) : null;

      const egs_p10 = selectedAnimalLHS?.egsP10?.[item.dia] ?? item.egs;
      const egs_p90 = selectedAnimalLHS?.egsP90?.[item.dia] ?? item.egs;
      const aol_p10 = selectedAnimalLHS?.aolP10?.[item.dia] ?? item.aol;
      const aol_p90 = selectedAnimalLHS?.aolP90?.[item.dia] ?? item.aol;
      const imf_p10 = selectedAnimalLHS?.imfP10?.[item.dia] ?? item.imf;
      const imf_p90 = selectedAnimalLHS?.imfP90?.[item.dia] ?? item.imf;
      const peso_p10 = selectedAnimalLHS?.pesoP10?.[item.dia] ?? item.peso;
      const peso_p90 = selectedAnimalLHS?.pesoP90?.[item.dia] ?? item.peso;

      return {
        ...item,
        egs_p10,
        egs_p90,
        aol_p10,
        aol_p90,
        imf_p10,
        imf_p90,
        peso_p10,
        peso_p90,
        egs_real: isReal ? item.egs : null,
        egs_estimada: isEst ? item.egs : null,
        egs_range: isEst ? [egs_p10, egs_p90] : [item.egs, item.egs],
        aol_real: isReal ? item.aol : null,
        aol_estimada: isEst ? item.aol : null,
        aol_range: isEst ? [aol_p10, aol_p90] : [item.aol, item.aol],
        imf_real: isReal ? item.imf : null,
        imf_estimada: isEst ? item.imf : null,
        imf_range: isEst ? [imf_p10, imf_p90] : [item.imf, item.imf],
        peso_real: isReal ? item.peso : null,
        peso_estimado: isEst ? item.peso : null,
        peso_range: isEst ? [peso_p10, peso_p90] : [item.peso, item.peso],
        peso_pesagem_real: realPt ? realPt.pesoReal : null,
        egs_exame,
        aol_exame,
        imf_exame
      };
    });
  }, [selectedAnimalProjection, maxExamDiaAnimal, animalRealWeights, selectedAnimal, calibration, selectedAnimalLHS]);

  const selectedAnimalProfitCurveData = useMemo(() => {
    if (!selectedAnimalLHS) return [];
    const dias = Object.keys(selectedAnimalLHS.lucroMedioPorDia)
      .map(Number)
      .filter(d => d % 10 === 0 || d === selectedAnimalLHS.tEstrelaRobusto || d === selectedAnimalLHS.tEstrelaDeterminista)
      .sort((a, b) => a - b);
    return dias.map(dia => ({
      dia,
      lucroMedio: selectedAnimalLHS.lucroMedioPorDia[dia] ?? 0,
      lucroP10: selectedAnimalLHS.lucroP10[dia] ?? 0,
      lucroP90: selectedAnimalLHS.lucroP90[dia] ?? 0,
      probabilidadePrejuizo: selectedAnimalLHS.probabilidadePrejuizo[dia] ?? 0
    }));
  }, [selectedAnimalLHS]);

  // Ranking dos animais do lote ativo avaliado dinamicamente no dia atual do lote (maxExamDiaLote)
  const rankingAnimais = useMemo(() => {
    const diaHoje = maxExamDiaLote;
    return filteredAnimals.map((animal, idx) => {
      const animalMaxDia = animal.exames.length > 0 ? Math.max(...animal.exames.map(ex => ex.diaDeCocho)) : 0;
      const horizon = Math.max(150, Math.ceil((Math.max(diaHoje, animalMaxDia) + 45) / 5) * 5);
      const bayesian = useBayesianIndividual
        ? estimateIndividualBayesianProfile(animal, connectedInputs.gmd, connectedInputs, calibration, useThermalStress)
        : undefined;
      const proj = projectAnimalGrowth(animal, connectedInputs, activeContract, calibration, horizon, undefined, undefined, advancedConfig);
      const lhs = runLHSUltrasoundSimulation(animal, connectedInputs, activeContract, calibration, {
        N: Math.min(400, lhsIterations),
        seed: simSeed + idx,
        errorTolerance: riskTolerance,
        copulaType,
        lambdaAversao,
        advancedConfig
      });

      const ptHoje = findNearestByDay(proj, diaHoje) || proj[proj.length - 1];
      const ptOtimo = findNearestByDay(proj, lhs.tEstrelaRobusto) || proj[proj.length - 1];
      const riscoKeys = Object.keys(lhs.probabilidadePrejuizo).map(Number);
      const nearestHojeRiskDay = riscoKeys.length
        ? riscoKeys.reduce((a, b) => (Math.abs(b - diaHoje) < Math.abs(a - diaHoje) ? b : a))
        : diaHoje;
      const nearestOptRiskDay = riscoKeys.length
        ? riscoKeys.reduce((a, b) => (Math.abs(b - lhs.tEstrelaRobusto) < Math.abs(a - lhs.tEstrelaRobusto) ? b : a))
        : lhs.tEstrelaRobusto;

      return {
        id: animal.id,
        raca: animal.raca,
        pesoEntrada: animal.pesoEntrada,
        diaHoje: ptHoje.dia,
        pesoHoje: ptHoje.peso,
        egsHoje: ptHoje.egs,
        lucroHoje: ptHoje.lucro,
        classificacaoHoje: ptHoje.classificacao,
        gmdPosterior: bayesian ? bayesian.gmdPosterior : connectedInputs.gmd * (calibration.multiplierGmd || 1),
        classificacaoDesempenho: bayesian ? bayesian.classificacaoDesempenho : 'padrao',
        tEstrelaDeterminista: lhs.tEstrelaDeterminista,
        tEstrelaRobusto: lhs.tEstrelaRobusto,
        lucroNoOtimo: ptOtimo.lucro,
        riscoHoje: lhs.probabilidadePrejuizo[nearestHojeRiskDay] ?? 0,
        riscoNoOtimo: lhs.probabilidadePrejuizo[nearestOptRiskDay] ?? 0,
        examesCount: animal.exames.length
      };
    });
  }, [filteredAnimals, maxExamDiaLote, connectedInputs, activeContract, calibration, lhsIterations, simSeed, riskTolerance, copulaType, lambdaAversao, advancedConfig, useBayesianIndividual, useThermalStress]);

  const filteredRanking = useMemo(() => {
    let result = rankingAnimais;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(r => r.id.toLowerCase().includes(q) || r.raca.toLowerCase().includes(q));
    }
    if (selectedReadinessGroup) {
      result = result.filter(r => {
        if (selectedReadinessGroup === 'imediato') return r.tEstrelaRobusto <= threshold1;
        if (selectedReadinessGroup === 'curto') return r.tEstrelaRobusto > threshold1 && r.tEstrelaRobusto <= threshold2;
        if (selectedReadinessGroup === 'medio') return r.tEstrelaRobusto > threshold2 && r.tEstrelaRobusto <= threshold3;
        if (selectedReadinessGroup === 'longo') return r.tEstrelaRobusto > threshold3;
        return true;
      });
    }
    return result;
  }, [rankingAnimais, searchQuery, selectedReadinessGroup, threshold1, threshold2, threshold3]);

  const readinessChartData = useMemo(() => {
    const imedCount = rankingAnimais.filter(r => r.tEstrelaRobusto <= threshold1).length;
    const curtoCount = rankingAnimais.filter(r => r.tEstrelaRobusto > threshold1 && r.tEstrelaRobusto <= threshold2).length;
    const medioCount = rankingAnimais.filter(r => r.tEstrelaRobusto > threshold2 && r.tEstrelaRobusto <= threshold3).length;
    const longoCount = rankingAnimais.filter(r => r.tEstrelaRobusto > threshold3).length;

    return [
      { name: 'Imediato', value: imedCount, color: '#10b981' },
      { name: 'Curto Prazo', value: curtoCount, color: '#f59e0b' },
      { name: 'Médio Prazo', value: medioCount, color: '#3b82f6' },
      { name: 'Longo Prazo', value: longoCount, color: '#a855f7' }
    ];
  }, [rankingAnimais, threshold1, threshold2, threshold3]);

  // Comparativo entre lotes usando o dia atual real de cada lote
  const allAnimalsCalculated = useMemo(() => {
    const lotMaxDays = new Map<string, number>();
    lots.forEach(l => {
      const lAnimals = animals.filter(a => (a.loteId || 'LOTE-A') === l.id);
      const maxD = Math.max(0, ...lAnimals.flatMap(a => a.exames.map(ex => ex.diaDeCocho)));
      lotMaxDays.set(l.id, maxD);
    });

    return animals.map((animal, idx) => {
      const loteId = animal.loteId || 'LOTE-A';
      const diaHojeLot = lotMaxDays.get(loteId) ?? 0;
      const horizon = Math.max(150, Math.ceil((diaHojeLot + 45) / 5) * 5);
      const proj = projectAnimalGrowth(animal, connectedInputs, activeContract, calibration, horizon, undefined, undefined, advancedConfig);
      const lhs = runLHSUltrasoundSimulation(animal, connectedInputs, activeContract, calibration, {
        N: 250,
        seed: simSeed + idx,
        errorTolerance: riskTolerance,
        copulaType,
        lambdaAversao,
        advancedConfig
      });
      const ptHoje = findNearestByDay(proj, diaHojeLot) || proj[proj.length - 1];

      return {
        id: animal.id,
        loteId,
        pesoHoje: ptHoje.peso,
        egsHoje: ptHoje.egs,
        tEstrelaRobusto: lhs.tEstrelaRobusto,
        tEstrelaDeterminista: lhs.tEstrelaDeterminista
      };
    });
  }, [animals, lots, connectedInputs, activeContract, calibration, simSeed, riskTolerance, copulaType, lambdaAversao, advancedConfig]);

  const loteComparisonStats = useMemo(() => {
    return lots.map(lot => {
      const lotAnimals = allAnimalsCalculated.filter(a => a.loteId === lot.id);
      const count = lotAnimals.length;
      if (count === 0) {
        return { id: lot.id, name: lot.name, count: 0, avgEgs: 0, avgPeso: 0, avgIdadeAbate: 0, shortWindowCount: 0, shortWindowPct: 0 };
      }
      const totalEgs = lotAnimals.reduce((s, a) => s + a.egsHoje, 0);
      const totalPeso = lotAnimals.reduce((s, a) => s + a.pesoHoje, 0);
      const totalIdade = lotAnimals.reduce((s, a) => s + a.tEstrelaRobusto, 0);
      const shortWindowCount = lotAnimals.filter(a => a.tEstrelaRobusto <= threshold2).length;
      return {
        id: lot.id,
        name: lot.name,
        count,
        avgEgs: totalEgs / count,
        avgPeso: totalPeso / count,
        avgIdadeAbate: totalIdade / count,
        shortWindowCount,
        shortWindowPct: (shortWindowCount / count) * 100
      };
    });
  }, [lots, allAnimalsCalculated, threshold2]);

  const maxShortWindowPct = useMemo(() => {
    const selectedStats = loteComparisonStats.filter(s => selectedLotsForComparison.includes(s.id) && s.count > 0);
    if (selectedStats.length === 0) return -1;
    const maxVal = Math.max(...selectedStats.map(s => s.shortWindowPct));
    return maxVal > 0 ? maxVal : -1;
  }, [loteComparisonStats, selectedLotsForComparison]);

  const loteProfitCurveData = useMemo(() => {
    return runLHSLotSimulation(filteredAnimals, connectedInputs, activeContract, calibration, {
      N: Math.min(300, lhsIterations),
      seed: simSeed,
      errorTolerance: riskTolerance,
      copulaType,
      lambdaAversao,
      advancedConfig
    });
  }, [filteredAnimals, connectedInputs, activeContract, calibration, lhsIterations, simSeed, riskTolerance, copulaType, lambdaAversao, advancedConfig]);

  const loteRealWeights = useMemo(() => {
    const points: { dia: number; pesoReal: number }[] = [];
    if (filteredAnimals.length > 0) {
      const avgEntrada = filteredAnimals.reduce((sum, a) => sum + a.pesoEntrada, 0) / filteredAnimals.length;
      points.push({ dia: 0, pesoReal: Math.round(avgEntrada * 10) / 10 });
      const examDays = Array.from(new Set(filteredAnimals.flatMap(a => a.exames.map(ex => ex.diaDeCocho))));
      examDays.forEach(dia => {
        const examsOnDia = filteredAnimals.flatMap(a => a.exames.filter(ex => ex.diaDeCocho === dia && ex.peso !== undefined && ex.peso > 0));
        if (examsOnDia.length > 0) {
          const avgWeight = examsOnDia.reduce((sum, ex) => sum + (ex.peso || 0), 0) / examsOnDia.length;
          points.push({ dia, pesoReal: Math.round(avgWeight * 10) / 10 });
        }
      });
    }
    return points.sort((a, b) => a.dia - b.dia);
  }, [filteredAnimals]);

  const processedLoteProfitCurveData = useMemo(() => {
    if (!loteProfitCurveData) return [];
    return loteProfitCurveData.map(item => {
      const isReal = item.dia <= maxExamDiaLote;
      const isEst = item.dia >= maxExamDiaLote;
      const realPt = loteRealWeights.find(pt => Math.abs(pt.dia - item.dia) < 2.5);

      const egs_p10 = item.egsP10 ?? item.egs;
      const egs_p90 = item.egsP90 ?? item.egs;
      const aol_p10 = item.aolP10 ?? item.aol;
      const aol_p90 = item.aolP90 ?? item.aol;
      const imf_p10 = item.imfP10 ?? item.imf;
      const imf_p90 = item.imfP90 ?? item.imf;
      const peso_p10 = item.pesoP10 ?? item.peso;
      const peso_p90 = item.pesoP90 ?? item.peso;

      const examsOnDia = filteredAnimals.flatMap(a => a.exames).filter(ex => Math.abs(ex.diaDeCocho - item.dia) < 0.5);
      let egs_exame: number | null = null;
      let aol_exame: number | null = null;
      let imf_exame: number | null = null;

      if (examsOnDia.length > 0) {
        const sumEgs = examsOnDia.reduce((s, ex) => s + Math.max(0.2, ex.egs) * calibration.multiplierEgs, 0);
        const sumAol = examsOnDia.reduce((s, ex) => s + Math.max(20, ex.aol) * (calibration.multiplierAol ?? 1.0), 0);
        const sumImf = examsOnDia.reduce((s, ex) => s + Math.max(0.1, ex.imf) * (calibration.multiplierImf ?? 1.0), 0);
        egs_exame = Math.round((sumEgs / examsOnDia.length) * 100) / 100;
        aol_exame = Math.round((sumAol / examsOnDia.length) * 10) / 10;
        imf_exame = Math.round((sumImf / examsOnDia.length) * 100) / 100;
      }

      return {
        ...item,
        egs_p10,
        egs_p90,
        aol_p10,
        aol_p90,
        imf_p10,
        imf_p90,
        peso_p10,
        peso_p90,
        egs_real: isReal ? item.egs : null,
        egs_estimada: isEst ? item.egs : null,
        egs_range: isEst ? [egs_p10, egs_p90] : [item.egs, item.egs],
        aol_real: isReal ? item.aol : null,
        aol_estimada: isEst ? item.aol : null,
        aol_range: isEst ? [aol_p10, aol_p90] : [item.aol, item.aol],
        imf_real: isReal ? item.imf : null,
        imf_estimada: isEst ? item.imf : null,
        imf_range: isEst ? [imf_p10, imf_p90] : [item.imf, item.imf],
        peso_real: isReal ? item.peso : null,
        peso_estimado: isEst ? item.peso : null,
        peso_range: isEst ? [peso_p10, peso_p90] : [item.peso, item.peso],
        peso_pesagem_real: realPt ? realPt.pesoReal : null,
        egs_exame,
        aol_exame,
        imf_exame
      };
    });
  }, [loteProfitCurveData, maxExamDiaLote, loteRealWeights, filteredAnimals, calibration]);

  const avgLoteOptimumRobusto = useMemo(() => {
    if (rankingAnimais.length === 0) return Math.max(30, maxExamDiaLote);
    return Math.round(rankingAnimais.reduce((sum, r) => sum + r.tEstrelaRobusto, 0) / rankingAnimais.length);
  }, [rankingAnimais, maxExamDiaLote]);

  const loteLHS = useMemo(() => {
    if (!loteProfitCurveData || loteProfitCurveData.length === 0) return null;
    const probabilidadePrejuizoMap: Record<number, number> = {};
    const lucroMedioMap: Record<number, number> = {};
    const lucroP10Map: Record<number, number> = {};
    const lucroP90Map: Record<number, number> = {};
    const var95Map: Record<number, number> = {};
    const cvar95Map: Record<number, number> = {};

    const lotCandidates = loteProfitCurveData.map(item => {
      probabilidadePrejuizoMap[item.dia] = item.probabilidadePrejuizo;
      lucroMedioMap[item.dia] = item.lucroMedio;
      lucroP10Map[item.dia] = item.lucroP10;
      lucroP90Map[item.dia] = item.lucroP90;
      var95Map[item.dia] = item.var95;
      cvar95Map[item.dia] = item.cvar95;
      return {
        dia: item.dia,
        lucroDeterministico: item.lucroMedio,
        lucroMedio: item.lucroMedio,
        probabilidadePrejuizo: item.probabilidadePrejuizo,
        cvar95: item.cvar95
      };
    });

    const lotDecisions = selectOptimalSlaughterDays(
      lotCandidates,
      maxExamDiaLote,
      riskTolerance,
      lambdaAversao,
      activeContract.basePrecoArroba,
      effectiveBayDailyOpportunity
    );

    return {
      tEstrelaDeterminista: lotDecisions.tEstrelaDeterminista,
      tEstrelaRobusto: lotDecisions.tEstrelaRobusto,
      minDecisionDia: lotDecisions.minDecisionDia,
      feasibleRiskFound: lotDecisions.feasibleRiskFound,
      probabilidadePrejuizo: probabilidadePrejuizoMap,
      lucroMedioPorDia: lucroMedioMap,
      lucroP10: lucroP10Map,
      lucroP90: lucroP90Map,
      var95: var95Map,
      cvar95: cvar95Map
    };
  }, [loteProfitCurveData, maxExamDiaLote, riskTolerance, lambdaAversao, activeContract.basePrecoArroba, effectiveBayDailyOpportunity]);

  const lotOptimalDay = loteLHS?.tEstrelaRobusto ?? avgLoteOptimumRobusto;

  // KPIs dinâmicos reais da Tab 1
  const lotKPIs = useMemo(() => {
    const n = rankingAnimais.length;
    if (n === 0) {
      return {
        avgLucroHoje: 0,
        avgLucroOtimo: 0,
        ganhoMarginalCab: 0,
        ganhoMarginalTotal: 0,
        ganhoPct: 0,
        prontosImediato: 0,
        prontosHojeExato: 0,
        riscoMedioOtimo: 0
      };
    }

    const avgLucroHoje = rankingAnimais.reduce((s, r) => s + r.lucroHoje, 0) / n;
    const avgLucroOtimo = rankingAnimais.reduce((s, r) => s + r.lucroNoOtimo, 0) / n;
    const ganhoMarginalCab = avgLucroOtimo - avgLucroHoje;
    const ganhoMarginalTotal = ganhoMarginalCab * n;
    const ganhoPct = Math.abs(avgLucroHoje) > 1 ? (ganhoMarginalCab / Math.abs(avgLucroHoje)) * 100 : 0;

    const prontosImediato = rankingAnimais.filter(r => r.tEstrelaRobusto <= threshold1).length;
    const prontosHojeExato = rankingAnimais.filter(r => r.tEstrelaRobusto <= maxExamDiaLote).length;

    const ptLoteOpt = findNearestByDay(loteProfitCurveData, lotOptimalDay);
    const riscoMedioOtimo = ptLoteOpt ? ptLoteOpt.probabilidadePrejuizo : rankingAnimais.reduce((s, r) => s + r.riscoNoOtimo, 0) / n;

    return {
      avgLucroHoje,
      avgLucroOtimo,
      ganhoMarginalCab,
      ganhoMarginalTotal,
      ganhoPct,
      prontosImediato,
      prontosHojeExato,
      riscoMedioOtimo
    };
  }, [rankingAnimais, threshold1, maxExamDiaLote, loteProfitCurveData, lotOptimalDay]);

  // Concordância Bland-Altman real a partir dos animais abatidos (do lote ativo ou do rebanho se lote ativo não tiver abates)
  const blandAltman = useMemo(() => {
    const lotHasSlaughter = filteredAnimals.some(a => a.abateReal !== undefined);
    const source = lotHasSlaughter ? filteredAnimals : animals;
    return computeBlandAltmanMetrics(source, connectedInputs, activeContract);
  }, [filteredAnimals, animals, connectedInputs, activeContract]);

  const loteAnimal = useMemo(() => {
    if (!filteredAnimals || filteredAnimals.length === 0) return null;
    const avgEntrada = filteredAnimals.reduce((sum, a) => sum + a.pesoEntrada, 0) / filteredAnimals.length;
    const maxDia = maxExamDiaLote;
    const examsAtMax = filteredAnimals.flatMap(a => a.exames).filter(ex => ex.diaDeCocho === maxDia);
    const avgAol = examsAtMax.length ? examsAtMax.reduce((s, e) => s + e.aol, 0) / examsAtMax.length : 55;
    const avgEgs = examsAtMax.length ? examsAtMax.reduce((s, e) => s + e.egs, 0) / examsAtMax.length : 3.5;
    const avgImf = examsAtMax.length ? examsAtMax.reduce((s, e) => s + e.imf, 0) / examsAtMax.length : 2.0;

    return {
      id: `LOTE-${activeLot?.id || 'global'}`,
      raca: filteredAnimals[0]?.raca || 'nelore',
      sexo: filteredAnimals[0]?.sexo || 'macho',
      frameSize: filteredAnimals[0]?.frameSize || 'medio',
      dataEntrada: activeLot?.dataInicioConfinamento || new Date().toISOString().slice(0, 10),
      pesoEntrada: Math.round(avgEntrada),
      exames: [
        {
          id: 'ex-lote-avg',
          diaDeCocho: maxDia,
          dataExame: new Date().toISOString().slice(0, 10),
          aol: Math.round(avgAol * 10) / 10,
          egs: Math.round(avgEgs * 100) / 100,
          imf: Math.round(avgImf * 100) / 100,
          tecnicoId: activeLot?.operador || 'Média Coletiva',
          equipamentoId: activeLot?.marcaEquipamento || 'RTU Pro'
        }
      ]
    } as RTUAnimal;
  }, [filteredAnimals, maxExamDiaLote, activeLot]);

  const loteProjection = useMemo(() => {
    if (!processedLoteProfitCurveData) return [];
    return processedLoteProfitCurveData.map(item => ({
      dia: item.dia,
      peso: item.peso,
      aol: item.aol,
      egs: item.egs,
      imf: item.imf,
      lucro: item.lucroMedio,
      classificacao: item.egs < 1.0 ? '1_ausente' : item.egs < 3.0 ? '2_escassa' : item.egs < 6.0 ? '3_mediana' : item.egs <= 10.0 ? '4_uniforme' : '5_excessiva'
    }));
  }, [processedLoteProfitCurveData]);

  // ============================================================================
  // HANDLERS OPERACIONAIS
  // ============================================================================

  const handleAddExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examAnimalId) return;

    const newExam: RTUExam = {
      id: 'ex-' + Date.now(),
      diaDeCocho: Math.max(0, Number(examDia) || 0),
      dataExame: new Date().toISOString().slice(0, 10),
      aol: Math.max(15, Number(examAol) || 50),
      egs: Math.max(0.2, Number(examEgs) || 2),
      imf: Math.max(0.1, Number(examImf) || 1.2),
      tecnicoId: examTecnico.trim() || 'Operador',
      equipamentoId: examEquipamento.trim() || 'RTU',
      peso: examPeso > 0 ? Number(examPeso) : undefined
    };

    setAnimals(prev =>
      prev.map(animal => {
        if (animal.id === examAnimalId) {
          const outrosExames = animal.exames.filter(ex => ex.diaDeCocho !== newExam.diaDeCocho);
          const sorted = [...outrosExames, newExam].sort((a, b) => a.diaDeCocho - b.diaDeCocho);
          return { ...animal, exames: sorted };
        }
        return animal;
      })
    );

    setIsAddingExam(false);

    setAuditLogs(prev => [
      {
        id: 'audit-' + Date.now(),
        timestamp: new Date().toLocaleString('pt-BR'),
        usuarioId: 'Gerente Operacional',
        loteId: selectedLotId,
        hashEntradas: 'RTU-' + Math.floor(Math.random() * 100000),
        dadosSalvos: `Exame RTU (Dia ${newExam.diaDeCocho}) salvo para ${examAnimalId}: AOL=${newExam.aol} cm², EGS=${newExam.egs} mm, IMF=${newExam.imf}%${newExam.peso ? `, Peso=${newExam.peso} kg` : ''}.`,
        versaoModelo: calibration.version,
        versaoRegrasContrato: activeContract.id
      },
      ...prev
    ]);
    showRtuToast(`Exame RTU do dia ${newExam.diaDeCocho} salvo para ${examAnimalId}.`, 'success');
  };

  // Reseta de fato para o modelo base NASEM 1.00x
  const handleResetCalibrationToBase = () => {
    const baseCalib: RTUModelCalibration = {
      version: 'Base NASEM 2016 (1.00x)',
      multiplierGmd: 1.00,
      multiplierEgs: 1.00,
      multiplierRendimento: 1.00,
      multiplierAol: 1.00,
      multiplierImf: 1.00,
      maeCarcaca: 0,
      rmseEgs: 0,
      biasGeral: 0,
      driftDetected: false
    };
    setCalibration(baseCalib);
    setNeedsCalibration(false);
    setAuditLogs(prev => [
      {
        id: 'audit-reset-' + Date.now(),
        timestamp: new Date().toLocaleString('pt-BR'),
        usuarioId: 'Gerente Operacional',
        loteId: selectedLotId,
        hashEntradas: 'RESET-1.00X',
        dadosSalvos: `Calibração restaurada para parâmetros base NASEM 2016 (multiplicadores = 1.00x).`,
        versaoModelo: baseCalib.version,
        versaoRegrasContrato: activeContract.id
      },
      ...prev
    ]);
    showRtuToast('Multiplicadores restaurados para o padrão base NASEM (1.00x).', 'info');
  };

  const recalibrateWithCarcassData = (currentAnimals: RTUAnimal[], forceAlert = false) => {
    const animaisComAbate = currentAnimals.filter(a => a.abateReal !== undefined);
    if (animaisComAbate.length === 0) {
      if (forceAlert) {
        showRtuToast('Nenhum animal possui romaneio de abate cadastrado. Lance ao menos uma carcaça real para calibrar o modelo.', 'warning');
      }
      return;
    }

    const dadosAbateReais = animaisComAbate.map(a => ({
      animalId: a.id,
      pesoCarcacaQuenteReal: a.abateReal!.pesoCarcacaQuenteReal,
      egsRealMm: getSlaughterEgsValue(a.abateReal!),
      diasDeCocho: a.abateReal!.diasDeCocho ?? connectedInputs.tempoAlimentacao
    }));

    const calibrated = runModelCalibration(dadosAbateReais, currentAnimals, connectedInputs, activeContract);
    setCalibration(prev => ({
      ...prev,
      ...calibrated,
      version: `Calibração Real (${animaisComAbate.length} ani)`
    }));
    setNeedsCalibration(false);

    setAuditLogs(prev => [
      {
        id: 'audit-calib-real-' + Date.now(),
        timestamp: new Date().toLocaleString('pt-BR'),
        usuarioId: 'Gerente Operacional',
        loteId: selectedLotId,
        hashEntradas: 'CALIB-REAL-' + animaisComAbate.length,
        dadosSalvos: `Calibração Real (${animaisComAbate.length} ani): GMD=${calibrated.multiplierGmd.toFixed(2)}x, EGS=${calibrated.multiplierEgs.toFixed(2)}x, RC=${calibrated.multiplierRendimento.toFixed(2)}x (MAE=${calibrated.maeCarcaca} kg).`,
        versaoModelo: calibrated.version,
        versaoRegrasContrato: activeContract.id
      },
      ...prev
    ]);

    if (calibrated.driftDetected) {
      showRtuToast('Atenção: erro médio de carcaça acima de 12 kg detectado. Os multiplicadores foram ajustados preventivamente.', 'warning');
    } else if (forceAlert) {
      showRtuToast(
        `Calibração concluída (${animaisComAbate.length} carcaça(s)): GMD ${calibrated.multiplierGmd.toFixed(2)}x • EGS ${calibrated.multiplierEgs.toFixed(2)}x • RC ${calibrated.multiplierRendimento.toFixed(2)}x`,
        'success'
      );
    }
  };

  const handleSaveCarcassInfo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!carcassAnimalId) {
      showRtuToast('Selecione um animal para registrar o romaneio.', 'error');
      return;
    }

    let catEgs: RTUSlaughterResult['egsFrigorifico'] = '3_mediana';
    if (carcassEgsReal < 1.0) catEgs = '1_ausente';
    else if (carcassEgsReal < 3.0) catEgs = '2_escassa';
    else if (carcassEgsReal < 6.0) catEgs = '3_mediana';
    else if (carcassEgsReal <= 10.0) catEgs = '4_uniforme';
    else catEgs = '5_excessiva';

    const newAbate: RTUSlaughterResult = {
      animalId: carcassAnimalId,
      dataAbate: new Date().toISOString().split('T')[0],
      pesoCarcacaQuenteReal: carcassPesoReal,
      egsFrigorifico: catEgs,
      imfFrigorificoPerc: carcassImfReal,
      pHReal: carcassPhReal,
      precoEfetivoPago: activeContract.basePrecoArroba,
      receitaLiquidaReal: (carcassPesoReal / 15) * activeContract.basePrecoArroba,
      egsRealMm: carcassEgsReal,
      diasDeCocho: carcassDiasCocho
    };

    const updatedAnimals = animals.map(a => (a.id === carcassAnimalId ? { ...a, abateReal: newAbate } : a));
    setAnimals(updatedAnimals);
    setIsCarcassModalOpen(false);
    setEditingCarcassAnimalId(null);

    setAuditLogs(prev => [
      {
        id: 'audit-carcass-' + Date.now(),
        timestamp: new Date().toLocaleString('pt-BR'),
        usuarioId: 'Gerente Operacional',
        loteId: selectedLotId,
        hashEntradas: 'ROMANEIO-' + carcassAnimalId,
        dadosSalvos: `Romaneio salvo para ${carcassAnimalId}: PCQ=${carcassPesoReal} kg, EGS=${carcassEgsReal} mm, IMF=${carcassImfReal}%, pH=${carcassPhReal}, DOF=${carcassDiasCocho}d.`,
        versaoModelo: calibration.version,
        versaoRegrasContrato: activeContract.id
      },
      ...prev
    ]);

    if (autoCalibrate) {
      recalibrateWithCarcassData(updatedAnimals, false);
    } else {
      setNeedsCalibration(true);
    }
    showRtuToast(`Carcaça real de ${carcassAnimalId} salva com sucesso.`, 'success');
  };

  const handleDeleteCarcassInfo = (animalId: string) => {
    setRtuConfirmConfig({
      isOpen: true,
      title: 'Remover Dados de Carcaça',
      message: `Deseja remover o registro de romaneio frigorífico do animal ${animalId}?`,
      onConfirm: () => {
        const updatedAnimals = animals.map(a => {
          if (a.id === animalId) {
            const copy = { ...a };
            delete copy.abateReal;
            return copy;
          }
          return a;
        });
        setAnimals(updatedAnimals);
        if (autoCalibrate) {
          recalibrateWithCarcassData(updatedAnimals, false);
        } else {
          setNeedsCalibration(true);
        }
        showRtuToast(`Registro de carcaça de ${animalId} removido.`, 'info');
      }
    });
  };

  const handleUpdateLotField = (field: keyof LotState, value: unknown) => {
    setLots(prev => prev.map(l => (l.id === selectedLotId ? { ...l, [field]: value } : l)));
  };

  const handleAddAnimal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnimalId.trim()) {
      showRtuToast('Informe o identificador (RFID/brinco) do animal.', 'error');
      return;
    }

    if (editingAnimalId) {
      setAnimals(prev =>
        prev.map(a =>
          a.id === editingAnimalId
            ? {
                ...a,
                raca: newAnimalRaca,
                sexo: newAnimalSexo,
                frameSize: newAnimalFrame,
                pesoEntrada: newAnimalPesoEntrada,
                isAmostra: newAnimalIsAmostra
              }
            : a
        )
      );
      const editedId = editingAnimalId;
      setEditingAnimalId(null);
      setNewAnimalId('');
      setNewAnimalIsAmostra(false);
      showRtuToast(`Animal ${editedId} atualizado.`, 'success');
      return;
    }

    const cleanId = newAnimalId.trim().toUpperCase();
    if (animals.some(a => a.id.toUpperCase() === cleanId)) {
      showRtuToast('Já existe um animal cadastrado com este RFID.', 'error');
      return;
    }

    const newAnimal: RTUAnimal = {
      id: cleanId,
      loteId: selectedLotId,
      raca: newAnimalRaca,
      sexo: newAnimalSexo,
      frameSize: newAnimalFrame,
      pesoEntrada: Math.max(100, Number(newAnimalPesoEntrada) || 350),
      dataEntrada: activeLot.dataInicioConfinamento || '2026-04-10',
      exames: [],
      isAmostra: newAnimalIsAmostra
    };

    setAnimals(prev => [...prev, newAnimal]);
    setNewAnimalId('');
    setNewAnimalIsAmostra(false);
    showRtuToast(`Animal ${cleanId} cadastrado no lote ${selectedLotId}.`, 'success');
  };

  const handleStartEditAnimal = (animal: RTUAnimal) => {
    setEditingAnimalId(animal.id);
    setNewAnimalId(animal.id);
    setNewAnimalRaca(animal.raca);
    setNewAnimalSexo(animal.sexo);
    setNewAnimalFrame(animal.frameSize);
    setNewAnimalPesoEntrada(animal.pesoEntrada);
    setNewAnimalIsAmostra(!!animal.isAmostra);
  };

  const handleDeleteAnimal = (animalId: string) => {
    setRtuConfirmConfig({
      isOpen: true,
      title: 'Excluir Animal',
      message: `Deseja excluir o animal ${animalId} do lote ${selectedLotId}?`,
      onConfirm: () => {
        setAnimals(prev => prev.filter(a => a.id !== animalId));
        if (selectedAnimalId === animalId) {
          const remaining = animals.filter(a => a.loteId === selectedLotId && a.id !== animalId);
          if (remaining.length > 0) setSelectedAnimalId(remaining[0].id);
        }
        showRtuToast(`Animal ${animalId} removido.`, 'info');
      }
    });
  };

  const handleDeleteCurrentLot = () => {
    if (lots.length <= 1) {
      showRtuToast('Mantenha ao menos um lote ativo no sistema.', 'warning');
      return;
    }
    setRtuConfirmConfig({
      isOpen: true,
      title: 'Excluir Lote',
      message: `Excluir "${activeLot.name}" removerá o lote e todos os seus animais associados. Continuar?`,
      onConfirm: () => {
        const lotToDeleteId = selectedLotId;
        const remainingLots = lots.filter(l => l.id !== lotToDeleteId);
        setSelectedLotId(remainingLots[0].id);
        setLots(remainingLots);
        setAnimals(prev => prev.filter(a => a.loteId !== lotToDeleteId));
        showRtuToast(`Lote "${lotToDeleteId}" excluído.`, 'info');
      }
    });
  };

  const handleCreateLot = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = newLotId.trim().toUpperCase();
    if (!cleanId) {
      showRtuToast('Informe o código do lote.', 'error');
      return;
    }
    if (lots.some(l => l.id.toUpperCase() === cleanId)) {
      showRtuToast('Já existe um lote com este código.', 'error');
      return;
    }

    const newLot: LotState = {
      id: cleanId,
      name: newLotName.trim() || `Lote ${cleanId}`,
      description: newLotDesc.trim() || 'Lote de terminação em confinamento',
      dataInicioConfinamento: newLotInicio,
      dataMensuracao: newLotMensuracao,
      operador: newLotOperador,
      marcaEquipamento: newLotEquipamento,
      gmdMedioAlvo: Number(newLotGmd) || 1.5,
      dietaNome: newLotDieta || 'Ração Terminação Padrão'
    };

    const seed1: RTUAnimal = {
      id: `RFID-${cleanId}-01`,
      loteId: cleanId,
      raca: 'nelore',
      sexo: 'macho',
      frameSize: 'medio',
      pesoEntrada: 360,
      dataEntrada: newLotInicio,
      exames: [
        { id: `ex-${cleanId}-01-1`, diaDeCocho: 15, dataExame: '2026-04-25', aol: 56.0, egs: 1.6, imf: 1.2, tecnicoId: newLotOperador, equipamentoId: newLotEquipamento, peso: 382 },
        { id: `ex-${cleanId}-01-2`, diaDeCocho: 45, dataExame: '2026-05-25', aol: 69.0, egs: 2.8, imf: 1.8, tecnicoId: newLotOperador, equipamentoId: newLotEquipamento, peso: 425 }
      ],
      isAmostra: true
    };
    const seed2: RTUAnimal = {
      id: `RFID-${cleanId}-02`,
      loteId: cleanId,
      raca: 'cruzamento',
      sexo: 'macho',
      frameSize: 'grande',
      pesoEntrada: 390,
      dataEntrada: newLotInicio,
      exames: [
        { id: `ex-${cleanId}-02-1`, diaDeCocho: 15, dataExame: '2026-04-25', aol: 60.0, egs: 1.9, imf: 1.5, tecnicoId: newLotOperador, equipamentoId: newLotEquipamento, peso: 414 },
        { id: `ex-${cleanId}-02-2`, diaDeCocho: 45, dataExame: '2026-05-25', aol: 74.0, egs: 3.4, imf: 2.2, tecnicoId: newLotOperador, equipamentoId: newLotEquipamento, peso: 462 }
      ],
      isAmostra: true
    };

    setLots(prev => [...prev, newLot]);
    setAnimals(prev => [...prev, seed1, seed2]);
    setSelectedLotId(cleanId);
    setSelectedLotsForComparison(prev => [...prev, cleanId]);
    setIsNewLotModalOpen(false);
    setNewLotId('');
    setNewLotName('');
    setNewLotDesc('');
    showRtuToast(`Lote ${cleanId} criado com 2 animais iniciais de amostra.`, 'success');
  };

  const handleStartEditLot = () => {
    setEditLotName(activeLot.name);
    setEditLotDesc(activeLot.description);
    setEditLotInicio(activeLot.dataInicioConfinamento || '');
    setEditLotMensuracao(activeLot.dataMensuracao || '');
    setEditLotOperador(activeLot.operador || '');
    setEditLotEquipamento(activeLot.marcaEquipamento || '');
    setEditLotGmd(activeLot.gmdMedioAlvo || 1.5);
    setEditLotDieta(activeLot.dietaNome || '');
    setIsEditLotModalOpen(true);
  };

  const handleSaveLotEdit = (e: React.FormEvent) => {
    e.preventDefault();
    setLots(prev =>
      prev.map(l =>
        l.id === selectedLotId
          ? {
              ...l,
              name: editLotName.trim() || l.name,
              description: editLotDesc.trim(),
              dataInicioConfinamento: editLotInicio,
              dataMensuracao: editLotMensuracao,
              operador: editLotOperador,
              marcaEquipamento: editLotEquipamento,
              gmdMedioAlvo: Number(editLotGmd) || 1.5,
              dietaNome: editLotDieta
            }
          : l
      )
    );
    setIsEditLotModalOpen(false);
    showRtuToast(`Parâmetros do lote ${selectedLotId} atualizados.`, 'success');
  };

  const handleToggleAnimalSample = (animalId: string) => {
    setAnimals(prev => prev.map(a => (a.id === animalId ? { ...a, isAmostra: !a.isAmostra } : a)));
  };

  // Extrapola comparando o exame real de cada animal da amostra contra a expectativa NASEM no EXATO diaDeCocho daquele exame
  const handleExtrapolateSample = () => {
    const sampleAnimals = filteredAnimals.filter(a => a.isAmostra);
    if (sampleAnimals.length === 0) {
      showRtuToast('Marque ao menos um animal como Amostra na tabela ao lado.', 'warning');
      return;
    }

    const baseCalib: RTUModelCalibration = {
      version: 'base',
      multiplierGmd: 1.0,
      multiplierEgs: 1.0,
      multiplierRendimento: 1.0,
      multiplierAol: 1.0,
      multiplierImf: 1.0,
      maeCarcaca: 0,
      rmseEgs: 0,
      biasGeral: 0,
      driftDetected: false
    };

    let sumObsAol = 0, sumExpAol = 0;
    let sumObsEgs = 0, sumExpEgs = 0;
    let sumObsImf = 0, sumExpImf = 0;
    let sumObsGain = 0, sumExpGain = 0, countWeightGain = 0;
    let sumSqErrEgs = 0;
    let countExams = 0;

    sampleAnimals.forEach(a => {
      if (!a.exames || a.exames.length === 0) return;
      const sorted = [...a.exames].sort((x, y) => x.diaDeCocho - y.diaDeCocho);
      const latest = sorted[sorted.length - 1];
      const dof = Math.max(1, latest.diaDeCocho);

      // Projeta o animal SEM exames (modelo teórico NASEM puro na entrada) até o dia do exame
      const animalSemExames: RTUAnimal = { ...a, exames: [] };
      const projTeorica = projectAnimalGrowth(animalSemExames, connectedInputs, activeContract, baseCalib, dof, undefined, undefined, {
        useBayesianIndividual: false,
        useThermalStress
      });
      const expected = findNearestByDay(projTeorica, dof);
      if (!expected) return;

      sumObsAol += latest.aol;
      sumExpAol += Math.max(20, expected.aol);

      sumObsEgs += latest.egs;
      sumExpEgs += Math.max(0.3, expected.egs);

      sumObsImf += latest.imf;
      sumExpImf += Math.max(0.2, expected.imf);

      sumSqErrEgs += Math.pow(latest.egs - expected.egs, 2);

      if (latest.peso && latest.peso > a.pesoEntrada) {
        sumObsGain += latest.peso - a.pesoEntrada;
        sumExpGain += Math.max(1, expected.peso - a.pesoEntrada);
        countWeightGain++;
      }
      countExams++;
    });

    if (countExams === 0) {
      showRtuToast('Os animais marcados como amostra ainda não têm exames RTU cadastrados.', 'warning');
      return;
    }

    const multAol = Math.max(0.65, Math.min(1.50, sumObsAol / Math.max(1, sumExpAol)));
    const multEgs = Math.max(0.65, Math.min(1.50, sumObsEgs / Math.max(1, sumExpEgs)));
    const multImf = Math.max(0.65, Math.min(1.50, sumObsImf / Math.max(1, sumExpImf)));
    const multGmd =
      countWeightGain > 0
        ? Math.max(0.75, Math.min(1.30, sumObsGain / Math.max(1, sumExpGain)))
        : Math.max(0.85, Math.min(1.15, 0.5 + 0.5 * ((multAol + multEgs) / 2)));

    const rmseSampleEgs = Math.sqrt(sumSqErrEgs / countExams);

    const newCalibration: RTUModelCalibration = {
      version: `Amostragem Lote (${countExams} ani)`,
      multiplierGmd: Math.round(multGmd * 100) / 100,
      multiplierEgs: Math.round(multEgs * 100) / 100,
      multiplierRendimento: Math.round((1.0 + (multAol - 1.0) * 0.08) * 100) / 100,
      multiplierAol: Math.round(multAol * 100) / 100,
      multiplierImf: Math.round(multImf * 100) / 100,
      maeCarcaca: calibration.maeCarcaca,
      rmseEgs: Math.round(rmseSampleEgs * 100) / 100,
      biasGeral: calibration.biasGeral,
      driftDetected: Math.abs(multEgs - 1.0) > 0.25
    };

    setCalibration(newCalibration);
    setNeedsCalibration(false);

    setAuditLogs(prev => [
      {
        id: 'audit-extrapol-' + Date.now(),
        timestamp: new Date().toLocaleString('pt-BR'),
        usuarioId: 'Gerente Operacional',
        loteId: selectedLotId,
        hashEntradas: 'EXTRAPOL-' + countExams,
        dadosSalvos: `Extrapolação NASEM por amostra (${countExams} ani): AOL=${newCalibration.multiplierAol?.toFixed(2)}x, EGS=${newCalibration.multiplierEgs.toFixed(2)}x, IMF=${newCalibration.multiplierImf?.toFixed(2)}x, GMD=${newCalibration.multiplierGmd.toFixed(2)}x.`,
        versaoModelo: newCalibration.version,
        versaoRegrasContrato: activeContract.id
      },
      ...prev
    ]);

    showRtuToast(
      `Amostra (${countExams} ani) extrapolada contra curva NASEM no DOF exato:\nAOL ${newCalibration.multiplierAol?.toFixed(2)}x • EGS ${newCalibration.multiplierEgs.toFixed(2)}x • IMF ${newCalibration.multiplierImf?.toFixed(2)}x • GMD ${newCalibration.multiplierGmd.toFixed(2)}x`,
      'success'
    );
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    const lotInfo = lots.find(l => l.id === selectedLotId);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(11, 22, 37);
    doc.text('SimuBoi - Relatorio de Ultrassom & Abate Inteligente', 15, 20);

    doc.setDrawColor(200, 200, 200);
    doc.line(15, 24, 195, 24);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(90, 90, 90);
    doc.text(`Emissao: ${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR')}`, 15, 30);
    doc.text(`Calibracao Ativa: ${calibration.version} | Copula: ${copulaType.toUpperCase()}`, 15, 35);
    doc.text(`Contrato: ${activeContract.nomeFrigorifico} (Base R$ ${activeContract.basePrecoArroba.toFixed(2)}/@)`, 15, 40);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(11, 22, 37);
    doc.text('1. Resumo do Lote', 15, 50);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(50, 50, 50);
    doc.text(`Lote: ${selectedLotId} - ${lotInfo?.name || ''}`, 15, 56);
    doc.text(`Cabecas Monitoradas: ${filteredAnimals.length} | Dia Atual de Cocho (ultimo RTU): ${maxExamDiaLote} d`, 15, 61);
    doc.text(`Multiplicadores: GMD ${calibration.multiplierGmd.toFixed(2)}x | EGS ${calibration.multiplierEgs.toFixed(2)}x | AOL ${(calibration.multiplierAol ?? 1).toFixed(2)}x | RC ${calibration.multiplierRendimento.toFixed(2)}x`, 15, 66);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(11, 22, 37);
    doc.text('2. Indicadores Economicos e Prontidao', 15, 76);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(50, 50, 50);
    doc.text(`Prontos na Janela Imediata (t* Robusto <= ${threshold1}d): ${lotKPIs.prontosImediato} de ${filteredAnimals.length}`, 15, 82);
    doc.text(`Lucro Medio Hoje (Dia ${maxExamDiaLote}): R$ ${lotKPIs.avgLucroHoje.toFixed(2)} / ani`, 15, 87);
    doc.text(`Lucro Medio no Otimo Robusto (t* medio ${avgLoteOptimumRobusto}d): R$ ${lotKPIs.avgLucroOtimo.toFixed(2)} / ani`, 15, 92);
    doc.text(`Ganho Marginal Esperado com Otimizacao: R$ ${lotKPIs.ganhoMarginalTotal.toFixed(2)} no lote (${lotKPIs.ganhoMarginalCab >= 0 ? '+' : ''}R$ ${lotKPIs.ganhoMarginalCab.toFixed(2)}/ani)`, 15, 97);
    doc.text(`Risco de Prejuizo na Janela Otima: ${lotKPIs.riscoMedioOtimo.toFixed(1)}% (Tolerancia: ${(riskTolerance * 100).toFixed(0)}%)`, 15, 102);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(11, 22, 37);
    doc.text('3. Recomendacoes Individuais', 15, 114);

    let y = 121;
    doc.setFontSize(8.5);
    doc.text('Brinco', 15, y);
    doc.text('Raca', 42, y);
    doc.text('Entrada', 72, y);
    doc.text('Peso Atual', 96, y);
    doc.text('EGS Atual', 124, y);
    doc.text('t* Robusto', 150, y);
    doc.text('Lucro Otimo', 174, y);
    doc.line(15, y + 2, 195, y + 2);

    doc.setFont('helvetica', 'normal');
    y += 7;
    rankingAnimais.forEach(r => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.text(r.id, 15, y);
      doc.text(r.raca.toUpperCase(), 42, y);
      doc.text(`${r.pesoEntrada} kg`, 72, y);
      doc.text(`${r.pesoHoje.toFixed(0)} kg`, 96, y);
      doc.text(`${r.egsHoje.toFixed(1)} mm`, 124, y);
      doc.text(`${r.tEstrelaRobusto} d`, 150, y);
      doc.text(`R$ ${r.lucroNoOtimo.toFixed(2)}`, 174, y);
      y += 6;
    });

    doc.save(`relatorio-rtu-${selectedLotId.toLowerCase()}.pdf`);
    showRtuToast(`PDF exportado para o lote ${selectedLotId}.`, 'success');
  };

  // Custo diário da ração exibido no cabeçalho (com sobras de cocho)
  const dailyFeedCostWithSobras = useMemo(() => {
    const fatorSobras = 1 + Math.max(0, connectedInputs.sobrasCochoPerc || 0) / 100;
    return (
      ((connectedInputs.cmsVolumoso * connectedInputs.precoVolumoso) +
        (connectedInputs.cmsConcentrado * connectedInputs.precoConcentrado)) *
      fatorSobras
    );
  }, [connectedInputs]);

  return (
    <div className="space-y-4" id="rtu-module-container-wrapper">
      {/* CABEÇALHO UNIFICADO DO MÓDULO (LIMPO E OBJETIVO) */}
      <div
        className="ultrasound-slaughter-module bg-[#0b101d] rounded-2xl border border-slate-800/80 p-4 space-y-3.5 text-left"
        id="rtu-module-container"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 shrink-0">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-base font-display font-bold text-white tracking-tight">
                  Ultrassom & Otimização do Abate
                </h2>
                <span className="text-[11px] font-mono text-slate-400">
                  {calibration.version}
                </span>
                {needsCalibration && (
                  <button
                    type="button"
                    onClick={() => setSubTab('calibration')}
                    className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    Recalibrar romaneio
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Projeção NASEM 2016 ancorada por ultrassom (AOL, EGS, IMF) e decisão de abate sob risco (LHS).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportPDF}
              className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-teal-400" />
              Exportar PDF
            </button>
          </div>
        </div>

        {/* BARRA DE CONTEXTO DO LOTE ATIVO + DIETA + TOLERÂNCIA DE RISCO */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Lote Ativo:</span>
            <select
              value={selectedLotId}
              onChange={(e) => setSelectedLotId(e.target.value)}
              className="bg-[#060912] border border-slate-800 text-slate-100 rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:border-emerald-500 outline-none cursor-pointer"
            >
              {lots.map(l => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>

            <TooltipHelp text="Criar novo lote">
              <button
                type="button"
                onClick={() => setIsNewLotModalOpen(true)}
                className="p-1.5 rounded-lg bg-[#060912] hover:bg-slate-800 text-emerald-400 border border-slate-800 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </TooltipHelp>
            <TooltipHelp text="Editar lote selecionado">
              <button
                type="button"
                onClick={handleStartEditLot}
                className="p-1.5 rounded-lg bg-[#060912] hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </TooltipHelp>
            <TooltipHelp text="Excluir lote selecionado">
              <button
                type="button"
                onClick={handleDeleteCurrentLot}
                className="p-1.5 rounded-lg bg-[#060912] hover:bg-rose-950/50 text-rose-400 border border-slate-800 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </TooltipHelp>

            <span className="text-[11px] text-slate-500 hidden sm:inline ml-1">|</span>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Dieta:</span>
            <select
              value={activeLot.dietaNome}
              onChange={(e) => {
                const selectedName = e.target.value;
                const diet = availableDiets.find(d => d.name === selectedName);
                if (diet) {
                  handleUpdateLotField('dietaNome', diet.name);
                  handleUpdateLotField('gmdMedioAlvo', diet.gmd);
                }
              }}
              className="bg-[#060912] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-teal-300 focus:border-teal-500 outline-none cursor-pointer font-semibold max-w-[230px]"
            >
              {availableDiets.map(d => (
                <option key={`recs-diet-select-${d.name}`} value={d.name}>
                  {d.name} ({d.gmd.toFixed(2)} kg/d)
                </option>
              ))}
            </select>
          </div>

          {/* 5 MÉTRICAS COMPACTAS DO LOTE EM LINHA ÚNICA */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
            <div className="bg-[#060912] px-3 py-1.5 rounded-lg border border-slate-800/80">
              <span className="text-[9px] font-bold text-slate-500 uppercase block">GMD Base</span>
              <span className="font-mono font-bold text-white tabular-nums">{connectedInputs.gmd.toFixed(2)} kg/d</span>
            </div>
            <div className="bg-[#060912] px-3 py-1.5 rounded-lg border border-slate-800/80">
              <span className="text-[9px] font-bold text-slate-500 uppercase block">Giro de Baia</span>
              <button
                type="button"
                onClick={() => setSubTab('simulation')}
                className="font-mono font-bold text-emerald-400 hover:text-emerald-300 tabular-nums text-left cursor-pointer"
                title="Configurar custo de oportunidade do giro de baia e curva futura"
              >
                {effectiveBayDailyOpportunity > 0 ? `R$ ${effectiveBayDailyOpportunity.toFixed(2)}/d` : 'Desligado'}
              </button>
            </div>
            <div className="bg-[#060912] px-3 py-1.5 rounded-lg border border-slate-800/80">
              <span className="text-[9px] font-bold text-slate-500 uppercase block">Dieta/Ani/Dia</span>
              <span className="font-mono font-bold text-teal-400 tabular-nums">R$ {dailyFeedCostWithSobras.toFixed(2)}</span>
            </div>
            <div className="bg-[#060912] px-3 py-1.5 rounded-lg border border-slate-800/80">
              <span className="text-[9px] font-bold text-slate-500 uppercase block">
                {futuresConfig.enabled ? 'Arroba (90d / Hedge)' : 'Arroba Contrato'}
              </span>
              <button
                type="button"
                onClick={() => setSubTab('simulation')}
                className="font-mono font-bold text-slate-200 hover:text-emerald-300 tabular-nums text-left cursor-pointer"
                title="Editar contrato frigorífico e curva futura B3"
              >
                R$ {resolveArrobaAtDay(90, activeContract.basePrecoArroba, futuresConfig).effectiveBaseArroba.toFixed(2)}
              </button>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-[#060912] px-3 py-1.5 rounded-lg border border-slate-800/80 flex flex-col justify-center">
              <div className="flex items-center justify-between text-[9px] font-bold mb-1">
                <span className="text-slate-400 uppercase">Toler. Risco</span>
                <span className="text-emerald-400 font-mono tabular-nums">{(riskTolerance * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.30"
                step="0.01"
                value={riskTolerance}
                onChange={(e) => setRiskTolerance(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-800 rounded-lg appearance-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* CONTEÚDO DAS SUB-ABAS */}
      <div className="w-full">
        <AnimatePresence mode="wait">
          {/* ================================================================
              TAB 1: RECOMENDAÇÕES DE ABATE
              ================================================================ */}
          {subTab === 'recommendations' && (
            <motion.div
              key="recommendations"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-5"
            >
              {/* 3 KPIs Reais do Lote */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <TooltipHelp text="Diferença média de lucro líquido entre abater no dia atual do lote e aguardar o t* Robusto de cada animal.">
                  <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-1.5 h-full">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Ganho Marginal c/ Otimização RTU
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className={`text-2xl font-display font-bold font-mono tabular-nums ${lotKPIs.ganhoMarginalCab >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {lotKPIs.ganhoMarginalCab >= 0 ? '+' : ''}R$ {lotKPIs.ganhoMarginalCab.toFixed(2)}
                      </span>
                      <span className="text-xs text-slate-400">/ ani</span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                      Total no lote: R$ {lotKPIs.ganhoMarginalTotal.toFixed(2)} ({lotKPIs.ganhoPct >= 0 ? '+' : ''}{lotKPIs.ganhoPct.toFixed(1)}% sobre Dia {maxExamDiaLote})
                    </p>
                  </div>
                </TooltipHelp>

                <TooltipHelp text={`Animais cujo tempo ótimo robusto (t*) já chegou (≤ ${maxExamDiaLote}d) ou está dentro da janela imediata (≤ ${threshold1}d).`}>
                  <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-1.5 h-full">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Prontos na Janela Imediata (≤ {threshold1}d)
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-display font-bold text-white font-mono tabular-nums">
                        {lotKPIs.prontosImediato}
                      </span>
                      <span className="text-xs text-slate-400">/ {filteredAnimals.length} ani</span>
                    </div>
                    <p className="text-[11px] text-amber-400 flex items-center gap-1.5 font-medium">
                      <Target className="w-3.5 h-3.5 shrink-0" />
                      {lotKPIs.prontosHojeExato} já atingiram t* até o Dia {maxExamDiaLote}
                    </p>
                  </div>
                </TooltipHelp>

                <TooltipHelp text="Probabilidade de prejuízo líquido do lote na janela ótima média robusta (Simulação LHS + Cópula).">
                  <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-1.5 h-full">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Risco de Prejuízo na Janela Ótima
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className={`text-2xl font-display font-bold font-mono tabular-nums ${lotKPIs.riscoMedioOtimo <= riskTolerance * 100 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {lotKPIs.riscoMedioOtimo.toFixed(1)}%
                      </span>
                      <span className="text-xs text-slate-400">no Dia {lotOptimalDay}</span>
                    </div>
                    <p className={`text-[11px] flex items-center gap-1.5 font-medium ${lotKPIs.riscoMedioOtimo <= riskTolerance * 100 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {lotKPIs.riscoMedioOtimo <= riskTolerance * 100 ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Dentro da tolerância de {(riskTolerance * 100).toFixed(0)}%
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Acima da tolerância de {(riskTolerance * 100).toFixed(0)}%
                        </>
                      )}
                    </p>
                  </div>
                </TooltipHelp>
              </div>

              {/* Janelas de Prontidão */}
              <div className="bg-[#0e1422] rounded-xl border border-slate-800/80 p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                      Agrupamento por Janela de Prontidão (t* Robusto)
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Clique em uma faixa para filtrar a lista de animais abaixo ou ajuste os cortes de dias ao lado.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          const vals = e.target.value.split(',').map(Number);
                          setThreshold1(vals[0]);
                          setThreshold2(vals[1]);
                          setThreshold3(vals[2]);
                        }
                      }}
                      className="bg-[#060912] border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200 focus:border-emerald-500 outline-none cursor-pointer"
                      defaultValue=""
                    >
                      <option value="" disabled>Presets de janelas</option>
                      <option value="75,90,120">Padrão (75 / 90 / 120 d)</option>
                      <option value="28,42,60">Curto (28 / 42 / 60 d)</option>
                      <option value="42,90,150">Progressivo (42 / 90 / 150 d)</option>
                      <option value="90,120,150">Estendido (90 / 120 / 150 d)</option>
                    </select>

                    <div className="flex items-center gap-1.5 text-xs">
                      <input
                        type="number"
                        min={1}
                        max={threshold2 - 1}
                        value={threshold1}
                        onChange={(e) => {
                          const val = Math.max(1, Number(e.target.value));
                          setThreshold1(val);
                          if (val >= threshold2) setThreshold2(val + 1);
                          if (val + 1 >= threshold3) setThreshold3(val + 2);
                        }}
                        className="w-14 bg-[#060912] border border-slate-800 rounded-lg px-2 py-1 text-center font-mono text-emerald-400"
                        title="Corte Imediato (dias)"
                      />
                      <span className="text-slate-600">/</span>
                      <input
                        type="number"
                        min={threshold1 + 1}
                        max={threshold3 - 1}
                        value={threshold2}
                        onChange={(e) => {
                          const val = Math.max(threshold1 + 1, Number(e.target.value));
                          setThreshold2(val);
                          if (val >= threshold3) setThreshold3(val + 1);
                        }}
                        className="w-14 bg-[#060912] border border-slate-800 rounded-lg px-2 py-1 text-center font-mono text-amber-400"
                        title="Corte Curto Prazo (dias)"
                      />
                      <span className="text-slate-600">/</span>
                      <input
                        type="number"
                        min={threshold2 + 1}
                        value={threshold3}
                        onChange={(e) => setThreshold3(Math.max(threshold2 + 1, Number(e.target.value)))}
                        className="w-14 bg-[#060912] border border-slate-800 rounded-lg px-2 py-1 text-center font-mono text-blue-400"
                        title="Corte Médio Prazo (dias)"
                      />
                    </div>

                    {selectedReadinessGroup && (
                      <button
                        type="button"
                        onClick={() => setSelectedReadinessGroup(null)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" /> Limpar filtro
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                  <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      {
                        key: 'imediato',
                        title: 'Abate Imediato',
                        rule: `≤ ${threshold1} dias`,
                        count: readinessChartData[0].value,
                        color: 'text-emerald-400',
                        activeBorder: 'border-emerald-500 bg-emerald-500/10'
                      },
                      {
                        key: 'curto',
                        title: 'Curto Prazo',
                        rule: `${threshold1 + 1}–${threshold2} dias`,
                        count: readinessChartData[1].value,
                        color: 'text-amber-400',
                        activeBorder: 'border-amber-500 bg-amber-500/10'
                      },
                      {
                        key: 'medio',
                        title: 'Médio Prazo',
                        rule: `${threshold2 + 1}–${threshold3} dias`,
                        count: readinessChartData[2].value,
                        color: 'text-blue-400',
                        activeBorder: 'border-blue-500 bg-blue-500/10'
                      },
                      {
                        key: 'longo',
                        title: 'Longo Prazo',
                        rule: `> ${threshold3} dias`,
                        count: readinessChartData[3].value,
                        color: 'text-purple-400',
                        activeBorder: 'border-purple-500 bg-purple-500/10'
                      }
                    ].map(g => {
                      const pct = rankingAnimais.length > 0 ? ((g.count / rankingAnimais.length) * 100).toFixed(0) : '0';
                      const isSel = selectedReadinessGroup === g.key;
                      return (
                        <button
                          key={g.key}
                          type="button"
                          onClick={() => setSelectedReadinessGroup(isSel ? null : g.key)}
                          className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer space-y-2 ${
                            isSel ? g.activeBorder : 'bg-[#090e1a] border-slate-800/80 hover:border-slate-700'
                          }`}
                        >
                          <span className={`text-[10px] font-bold uppercase tracking-wider block ${g.color}`}>{g.title}</span>
                          <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-display font-bold text-white font-mono tabular-nums">{g.count}</span>
                            <span className="text-[11px] font-mono text-slate-400">{pct}%</span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-500 block">{g.rule}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="lg:col-span-4 flex items-center gap-4 bg-[#090e1a] p-3 rounded-xl border border-slate-800/80">
                    <div className="w-28 h-28 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={readinessChartData.filter(d => d.value > 0)}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={28}
                            outerRadius={46}
                            paddingAngle={3}
                          >
                            {readinessChartData
                              .filter(d => d.value > 0)
                              .map((entry, idx) => (
                                <Cell key={`cell-${idx}`} fill={entry.color} stroke="none" />
                              ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '11px' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-1.5 text-[11px] flex-1">
                      {readinessChartData.map(d => (
                        <div key={d.name} className="flex items-center justify-between gap-2 text-slate-300">
                          <span className="flex items-center gap-1.5 truncate">
                            <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: d.color }} />
                            {d.name}
                          </span>
                          <span className="font-mono font-bold tabular-nums text-white">{d.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Comparativo entre Lotes */}
              <div className="bg-[#0e1422] rounded-xl border border-slate-800/80 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                      Comparativo de Desempenho entre Lotes
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Médias zootécnicas no dia atual de cada lote e concentração de prontidão em curto prazo (≤ {threshold2}d).
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {lots.map(lot => {
                      const isSel = selectedLotsForComparison.includes(lot.id);
                      return (
                        <button
                          key={lot.id}
                          type="button"
                          onClick={() => {
                            if (isSel && selectedLotsForComparison.length > 1) {
                              setSelectedLotsForComparison(selectedLotsForComparison.filter(id => id !== lot.id));
                            } else if (!isSel) {
                              setSelectedLotsForComparison([...selectedLotsForComparison, lot.id]);
                            }
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                            isSel
                              ? 'bg-teal-500/15 text-teal-300 border-teal-500/30'
                              : 'bg-[#090e1a] text-slate-400 border-slate-800 hover:text-slate-200'
                          }`}
                        >
                          {lot.id}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-[#090e1a]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-[10px] uppercase tracking-wider">
                        <th className="p-3">Lote</th>
                        <th className="p-3 text-right">Animais</th>
                        <th className="p-3 text-right">EGS Médio</th>
                        <th className="p-3 text-right">Peso Médio</th>
                        <th className="p-3 text-right">t* Médio</th>
                        <th className="p-3 text-right">Janela Curta (≤ {threshold2}d)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {loteComparisonStats
                        .filter(s => selectedLotsForComparison.includes(s.id))
                        .map(stat => {
                          const isMax = maxShortWindowPct > 0 && Math.abs(stat.shortWindowPct - maxShortWindowPct) < 0.01;
                          const isCurrent = stat.id === selectedLotId;
                          return (
                            <tr
                              key={stat.id}
                              onClick={() => setSelectedLotId(stat.id)}
                              className={`cursor-pointer transition-colors ${
                                isCurrent ? 'bg-emerald-500/10' : 'hover:bg-slate-800/30'
                              }`}
                            >
                              <td className="p-3">
                                <div className="font-semibold text-white flex items-center gap-2">
                                  <span>{stat.name}</span>
                                  {isCurrent && <span className="text-[10px] font-mono text-emerald-400">(Ativo)</span>}
                                </div>
                              </td>
                              <td className="p-3 text-right font-mono tabular-nums text-slate-300">{stat.count}</td>
                              <td className="p-3 text-right font-mono tabular-nums text-emerald-400">
                                {stat.count > 0 ? `${stat.avgEgs.toFixed(2)} mm` : '—'}
                              </td>
                              <td className="p-3 text-right font-mono tabular-nums text-white">
                                {stat.count > 0 ? `${stat.avgPeso.toFixed(1)} kg` : '—'}
                              </td>
                              <td className="p-3 text-right font-mono tabular-nums text-amber-300 font-bold">
                                {stat.count > 0 ? `${stat.avgIdadeAbate.toFixed(0)} d` : '—'}
                              </td>
                              <td className="p-3 text-right font-mono tabular-nums">
                                <span className={isMax ? 'text-emerald-400 font-bold' : 'text-slate-200'}>
                                  {stat.count > 0 ? `${stat.shortWindowPct.toFixed(0)}% (${stat.shortWindowCount}/${stat.count})` : '—'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tabela Individual do Lote */}
              <div className="bg-[#0e1422] rounded-xl border border-slate-800/80 overflow-hidden">
                <div className="p-4 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                      Ranking de Decisão Individual — {activeLot.name}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Comparativo no Dia {maxExamDiaLote} vs ponto ótimo determinístico (t* Det.) e ajustado ao risco (t* Robusto).
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Filtrar RFID ou raça..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 bg-[#060912] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#090e1a] text-slate-400 text-[10px] uppercase tracking-wider border-b border-slate-800">
                        <th className="p-3">RFID</th>
                        <th className="p-3">Raça</th>
                        <th className="p-3 text-right">Peso (Dia {maxExamDiaLote})</th>
                        <th className="p-3 text-right">GMD Bayes.</th>
                        <th className="p-3 text-right">EGS Atual</th>
                        <th className="p-3">Acabamento</th>
                        <th className="p-3 text-right">t* Det.</th>
                        <th className="p-3 text-right">t* Robusto</th>
                        <th className="p-3 text-right">Lucro no Ótimo</th>
                        <th className="p-3 text-right">Risco Hoje</th>
                        <th className="p-3 text-center">Ficha</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredRanking.map(r => {
                        const badge = EGS_BADGE_MAP[r.classificacaoHoje] || EGS_BADGE_MAP['2_escassa'];
                        const perfLabel = r.classificacaoDesempenho === 'cabeceira'
                          ? 'Cabeceira'
                          : r.classificacaoDesempenho === 'fundo'
                          ? 'Fundo'
                          : 'Padrão';
                        const perfColor = r.classificacaoDesempenho === 'cabeceira'
                          ? 'text-emerald-400'
                          : r.classificacaoDesempenho === 'fundo'
                          ? 'text-amber-300'
                          : 'text-slate-400';
                        return (
                          <tr key={r.id} className="hover:bg-slate-800/25 transition-colors">
                            <td className="p-3 font-mono font-bold text-white">{r.id}</td>
                            <td className="p-3 capitalize text-slate-300">{r.raca}</td>
                            <td className="p-3 text-right font-mono tabular-nums text-white">{r.pesoHoje.toFixed(1)} kg</td>
                            <td className="p-3 text-right font-mono tabular-nums">
                              <span className="text-slate-200 font-semibold">{r.gmdPosterior.toFixed(2)}</span>
                              <span className={`block text-[10px] font-sans ${perfColor}`}>{perfLabel}</span>
                            </td>
                            <td className="p-3 text-right font-mono tabular-nums text-emerald-400 font-semibold">{r.egsHoje.toFixed(2)} mm</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${badge.cls}`}>
                                {badge.label}
                              </span>
                            </td>
                            <td className="p-3 text-right font-mono tabular-nums text-slate-300">{r.tEstrelaDeterminista} d</td>
                            <td className="p-3 text-right font-mono tabular-nums text-emerald-300 font-bold">
                              {r.tEstrelaRobusto} d
                              <span className="text-[10px] text-slate-400 font-normal ml-1">
                                ({r.tEstrelaRobusto <= r.diaHoje ? 'agora' : `+${r.tEstrelaRobusto - r.diaHoje}d`})
                              </span>
                            </td>
                            <td className="p-3 text-right font-mono tabular-nums text-white font-bold">R$ {r.lucroNoOtimo.toFixed(2)}</td>
                            <td className="p-3 text-right font-mono tabular-nums">
                              <span className={r.riscoHoje > riskTolerance * 100 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-semibold'}>
                                {r.riscoHoje.toFixed(1)}%
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedAnimalId(r.id);
                                  setSubTab('animal');
                                }}
                                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
                              >
                                Abrir
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================================================================
              TAB 2: CURVA DO ANIMAL (MICRO)
              ================================================================ */}
          {subTab === 'animal' && selectedAnimal && (
            <motion.div
              key="animal"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-5"
            >
              {/* Barra do Animal + Parâmetros NASEM 2016 */}
              {(() => {
                const nasem = getNASEMBreedParameters(selectedAnimal.raca, selectedAnimal.sexo, selectedAnimal.frameSize);
                return (
                  <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Animal do Lote:</span>
                      <select
                        value={selectedAnimal.id}
                        onChange={(e) => setSelectedAnimalId(e.target.value)}
                        className="bg-[#060912] border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white font-mono font-bold focus:outline-none focus:border-emerald-500 cursor-pointer"
                      >
                        {filteredAnimals.map(a => (
                          <option key={a.id} value={a.id}>
                            {a.id} ({a.raca.toUpperCase()} • {a.sexo} • {a.pesoEntrada} kg)
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          setExamAnimalId(selectedAnimal.id);
                          setIsAddingExam(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" /> Novo Exame
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div className="bg-[#060912] px-3 py-1.5 rounded-lg border border-slate-800/80">
                        <span className="text-[9px] text-slate-500 uppercase block">Grupo / PVref</span>
                        <span className="font-semibold text-white">
                          {nasem.racaCategoria === 'zebuina' ? 'Zebuíno' : nasem.racaCategoria === 'taurina' ? 'Taurino' : 'Cruzamento'}
                          <span className="font-mono text-slate-400 ml-1">({nasem.pvRef.toFixed(0)}kg)</span>
                        </span>
                      </div>
                      <div className="bg-[#060912] px-3 py-1.5 rounded-lg border border-slate-800/80">
                        <span className="text-[9px] text-slate-500 uppercase block">GMD Bayesiano</span>
                        <span className="font-mono font-bold text-emerald-400 tabular-nums">
                          {selectedAnimalBayesianProfile
                            ? `${selectedAnimalBayesianProfile.gmdPosterior.toFixed(2)} kg/d`
                            : `${connectedInputs.gmd.toFixed(2)} kg/d`}
                        </span>
                      </div>
                      <div className="bg-[#060912] px-3 py-1.5 rounded-lg border border-slate-800/80">
                        <span className="text-[9px] text-slate-500 uppercase block">Perfil / Ajuste RC</span>
                        <span className="font-mono font-bold text-purple-300 tabular-nums capitalize">
                          {selectedAnimalBayesianProfile
                            ? `${selectedAnimalBayesianProfile.classificacaoDesempenho} (${selectedAnimalBayesianProfile.rcAdjustmentPp >= 0 ? '+' : ''}${selectedAnimalBayesianProfile.rcAdjustmentPp.toFixed(1)}pp)`
                            : `Exp ${nasem.egsMaturityExp.toFixed(2)}`}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Foco Didático de Tecidos */}
              <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    Foco de Leitura Fisiológica (NASEM 2016)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'all', label: 'Visão Geral' },
                      { id: 'egs', label: 'Gordura EGS (mm)' },
                      { id: 'aol', label: 'Músculo AOL (cm²)' },
                      { id: 'imf', label: 'Marmoreio IMF (%)' },
                      { id: 'maturity', label: 'Fases de Maturidade' }
                    ].map(tab => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSelectedCurveFocus(tab.id as any)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                          selectedCurveFocus === tab.id
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                            : 'bg-[#090e1a] text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-[#090e1a] p-3.5 rounded-lg border border-slate-800/80 text-xs text-slate-300">
                  {selectedCurveFocus === 'all' && (
                    <p>
                      As curvas abaixo combinam os <strong className="text-white">exames reais (linha contínua)</strong> com a <strong className="text-emerald-400">projeção NASEM 2016 (tracejada)</strong> e a banda de incerteza P10–P90 da simulação LHS.
                    </p>
                  )}
                  {selectedCurveFocus === 'egs' && (
                    <p>
                      <strong className="text-emerald-400">Gordura Subcutânea (EGS):</strong> acelera não-linearmente quando o peso vivo se aproxima do <span className="font-mono">PVref</span>. É o principal critério do Farol da Qualidade para evitar deságio por acabamento escasso (&lt; 3,0 mm).
                    </p>
                  )}
                  {selectedCurveFocus === 'aol' && (
                    <p>
                      <strong className="text-blue-400">Área de Olho de Lombo (AOL):</strong> cresce mais rápido na fase inicial de confinamento (ganho muscular) e desacelera conforme o animal atinge maturidade corporal.
                    </p>
                  )}
                  {selectedCurveFocus === 'imf' && (
                    <p>
                      <strong className="text-amber-400">Marmoreio (IMF):</strong> deposição intramuscular progressiva que habilita bônus contratuais ao atingir 3,0% ou 5,0%, fortemente modulada por raça e densidade energética da dieta.
                    </p>
                  )}
                  {selectedCurveFocus === 'maturity' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
                      <div className="p-2.5 rounded-lg bg-[#060912] border border-slate-800">
                        <span className="font-bold text-blue-400 block">1. Crescimento Muscular (&lt; 80% PVref)</span>
                        <span className="text-slate-400">Predomina hipertrofia muscular (AOL) com alta eficiência alimentar.</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#060912] border border-slate-800">
                        <span className="font-bold text-teal-400 block">2. Transição (80%–95% PVref)</span>
                        <span className="text-slate-400">Início da cobertura subcutânea de gordura (EGS) e elevação do rendimento.</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#060912] border border-slate-800">
                        <span className="font-bold text-emerald-400 block">3. Terminação (&gt; 95% PVref)</span>
                        <span className="text-slate-400">Aceleração de EGS e marmoreio; custo marginal sobe, definindo o t* ótimo.</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Timeline + Curvas Biológicas */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-800/80 pb-2.5">
                    <Clock className="w-4 h-4 text-emerald-400" />
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Linha do Tempo RTU</h3>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="p-3 rounded-lg bg-[#090e1a] border border-slate-800/80">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Dia 0 • Entrada</span>
                      <span className="font-mono font-bold text-white">{selectedAnimal.pesoEntrada} kg</span>
                      <span className="text-[11px] text-slate-400 ml-2 capitalize">({selectedAnimal.raca} • {selectedAnimal.frameSize})</span>
                    </div>

                    {selectedAnimal.exames.map(ex => (
                      <div key={ex.id} className="p-3 rounded-lg bg-[#090e1a] border border-slate-800/80 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-teal-400 uppercase">Dia {ex.diaDeCocho}</span>
                          <span className="text-[10px] text-slate-500 font-mono">{ex.dataExame}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center font-mono">
                          <div className="bg-[#060912] p-1.5 rounded">
                            <span className="text-[9px] text-slate-500 block">AOL</span>
                            <span className="text-blue-300 font-bold">{ex.aol} cm²</span>
                          </div>
                          <div className="bg-[#060912] p-1.5 rounded">
                            <span className="text-[9px] text-slate-500 block">EGS</span>
                            <span className="text-emerald-400 font-bold">{ex.egs} mm</span>
                          </div>
                          <div className="bg-[#060912] p-1.5 rounded">
                            <span className="text-[9px] text-slate-500 block">IMF</span>
                            <span className="text-amber-300 font-bold">{ex.imf}%</span>
                          </div>
                        </div>
                        <p className="text-[10px] text-slate-500">
                          {ex.tecnicoId} • {ex.equipamentoId}{ex.peso ? ` • ${ex.peso} kg` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-2 space-y-5">
                  {/* Gráfico de Tecidos */}
                  <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider">Evolução de Carcaça (EGS, AOL e IMF)</h3>
                      <span className="text-[10px] text-slate-400">Faixa sombreada: P10–P90</span>
                    </div>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={processedAnimalProjection} margin={{ top: 10, right: 20, left: -5, bottom: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#131c2e" />
                          <XAxis dataKey="dia" stroke="#475569" tick={{ fontSize: 9, fill: '#94a3b8' }}>
                            <Label value="Dias de Cocho (DOF)" offset={-5} position="insideBottom" fill="#94a3b8" style={{ fontSize: 10 }} />
                          </XAxis>
                          <YAxis yAxisId="left" stroke="#10b981" tick={{ fontSize: 9, fill: '#94a3b8' }} />
                          <YAxis yAxisId="right" orientation="right" stroke="#3b82f6" tick={{ fontSize: 9, fill: '#94a3b8' }} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '10px', fontSize: '11px' }}
                          />
                          <Legend verticalAlign="top" height={32} iconType="circle" wrapperStyle={{ fontSize: 10 }} />
                          <Area yAxisId="left" type="monotone" dataKey="egs_range" stroke="none" fill="#10b981" fillOpacity={selectedCurveFocus === 'egs' || selectedCurveFocus === 'all' || selectedCurveFocus === 'maturity' ? 0.14 : 0.03} legendType="none" connectNulls />
                          <Area yAxisId="right" type="monotone" dataKey="aol_range" stroke="none" fill="#3b82f6" fillOpacity={selectedCurveFocus === 'aol' || selectedCurveFocus === 'all' || selectedCurveFocus === 'maturity' ? 0.14 : 0.03} legendType="none" connectNulls />
                          <Area yAxisId="left" type="monotone" dataKey="imf_range" stroke="none" fill="#eab308" fillOpacity={selectedCurveFocus === 'imf' || selectedCurveFocus === 'all' || selectedCurveFocus === 'maturity' ? 0.14 : 0.03} legendType="none" connectNulls />

                          <Line yAxisId="left" type="monotone" dataKey="egs_real" stroke="#10b981" strokeOpacity={selectedCurveFocus === 'egs' || selectedCurveFocus === 'all' || selectedCurveFocus === 'maturity' ? 1 : 0.25} strokeWidth={2.5} name="EGS (mm)" dot={false} connectNulls />
                          <Line yAxisId="left" type="monotone" dataKey="egs_estimada" stroke="#10b981" strokeOpacity={selectedCurveFocus === 'egs' || selectedCurveFocus === 'all' || selectedCurveFocus === 'maturity' ? 1 : 0.25} strokeDasharray="4 4" strokeWidth={2} legendType="none" dot={false} connectNulls />

                          <Line yAxisId="right" type="monotone" dataKey="aol_real" stroke="#3b82f6" strokeOpacity={selectedCurveFocus === 'aol' || selectedCurveFocus === 'all' || selectedCurveFocus === 'maturity' ? 1 : 0.25} strokeWidth={2.5} name="AOL (cm²)" dot={false} connectNulls />
                          <Line yAxisId="right" type="monotone" dataKey="aol_estimada" stroke="#3b82f6" strokeOpacity={selectedCurveFocus === 'aol' || selectedCurveFocus === 'all' || selectedCurveFocus === 'maturity' ? 1 : 0.25} strokeDasharray="4 4" strokeWidth={2} legendType="none" dot={false} connectNulls />

                          <Line yAxisId="left" type="monotone" dataKey="imf_real" stroke="#eab308" strokeOpacity={selectedCurveFocus === 'imf' || selectedCurveFocus === 'all' || selectedCurveFocus === 'maturity' ? 1 : 0.25} strokeWidth={2.5} name="IMF (%)" dot={false} connectNulls />
                          <Line yAxisId="left" type="monotone" dataKey="imf_estimada" stroke="#eab308" strokeOpacity={selectedCurveFocus === 'imf' || selectedCurveFocus === 'all' || selectedCurveFocus === 'maturity' ? 1 : 0.25} strokeDasharray="4 4" strokeWidth={2} legendType="none" dot={false} connectNulls />
                          {selectedAnimalLHS && (
                            <ReferenceLine yAxisId="left" x={selectedAnimalLHS.tEstrelaRobusto} stroke="#10b981" strokeDasharray="3 3" label={{ value: `Ótimo (${selectedAnimalLHS.tEstrelaRobusto}d)`, fill: '#10b981', fontSize: 9 }} />
                          )}
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Gráfico de Peso Vivo */}
                  <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider">Evolução e Predição de Peso Vivo</h3>
                      <span className="text-[10px] text-amber-400 font-mono">Meta: {userTargetWeight} kg</span>
                    </div>
                    <div className="h-60">
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={processedAnimalProjection} margin={{ top: 10, right: 20, left: 5, bottom: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#131c2e" />
                          <XAxis dataKey="dia" stroke="#475569" tick={{ fontSize: 9, fill: '#94a3b8' }} />
                          <YAxis domain={['auto', 'auto']} stroke="#94a3b8" tick={{ fontSize: 9 }} unit=" kg" />
                          <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '10px', fontSize: '11px' }} />
                          <Area type="monotone" dataKey="peso_range" stroke="none" fill="#10b981" fillOpacity={0.12} legendType="none" connectNulls />
                          <Line type="monotone" dataKey="peso_real" stroke="#10b981" strokeWidth={2.5} name="Peso Observado (kg)" dot={false} connectNulls />
                          <Line type="monotone" dataKey="peso_estimado" stroke="#10b981" strokeDasharray="4 4" strokeWidth={2.5} name="Peso Projetado (kg)" dot={false} connectNulls />
                          <Line type="monotone" dataKey="peso_pesagem_real" stroke="transparent" name="Pesagem Real" dot={{ stroke: '#3b82f6', strokeWidth: 2, r: 4, fill: '#60a5fa' }} />
                          <ReferenceLine y={userTargetWeight} stroke="#f59e0b" strokeDasharray="3 3" />
                          {selectedAnimalLHS && (
                            <ReferenceLine x={selectedAnimalLHS.tEstrelaRobusto} stroke="#10b981" strokeDasharray="3 3" label={{ value: `Ótimo (${selectedAnimalLHS.tEstrelaRobusto}d)`, fill: '#10b981', fontSize: 9 }} />
                          )}
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>

              {/* Gráficos Financeiros do Animal */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Curva de Lucro Esperado (R$/ani)</h3>
                    <span className="text-[10px] text-slate-400">Banda P10–P90</span>
                  </div>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={selectedAnimalProfitCurveData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#131c2e" />
                        <XAxis dataKey="dia" stroke="#475569" tick={{ fontSize: 9 }} />
                        <YAxis stroke="#94a3b8" tick={{ fontSize: 9 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '10px', fontSize: '11px' }} />
                        {selectedAnimalLHS && (
                          <ReferenceLine x={selectedAnimalLHS.tEstrelaRobusto} stroke="#10b981" strokeDasharray="3 3" label={{ value: `Ótimo (${selectedAnimalLHS.tEstrelaRobusto}d)`, fill: '#10b981', fontSize: 9 }} />
                        )}
                        <Area type="monotone" dataKey="lucroP90" stroke="transparent" fill="#10b981" fillOpacity={0.07} name="P90 (R$)" />
                        <Area type="monotone" dataKey="lucroMedio" stroke="#10b981" strokeWidth={2.5} fill="#10b981" fillOpacity={0.14} name="Lucro Médio (R$)" />
                        <Area type="monotone" dataKey="lucroP10" stroke="transparent" fill="#f87171" fillOpacity={0.07} name="P10 (R$)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Perfil de Risco de Prejuízo (%)</h3>
                    <span className="text-[10px] text-slate-400">Limite: {(riskTolerance * 100).toFixed(0)}%</span>
                  </div>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={selectedAnimalProfitCurveData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#131c2e" />
                        <XAxis dataKey="dia" stroke="#475569" tick={{ fontSize: 9 }} />
                        <YAxis stroke="#f87171" tick={{ fontSize: 9 }} unit="%" />
                        <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '10px', fontSize: '11px' }} />
                        {selectedAnimalLHS && (
                          <ReferenceLine x={selectedAnimalLHS.tEstrelaRobusto} stroke="#10b981" strokeDasharray="3 3" label={{ value: `Ótimo (${selectedAnimalLHS.tEstrelaRobusto}d)`, fill: '#10b981', fontSize: 9 }} />
                        )}
                        <ReferenceLine y={riskTolerance * 100} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: `Limite ${(riskTolerance * 100).toFixed(0)}%`, fill: '#f59e0b', fontSize: 9, position: 'insideTopRight' }} />
                        <Line type="monotone" dataKey="probabilidadePrejuizo" stroke="#f87171" strokeWidth={2.5} name="Risco de Prejuízo (%)" dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <RecommendationDriversCard
                animal={selectedAnimal}
                projection={selectedAnimalProjection}
                lhsResult={selectedAnimalLHS}
                contract={activeContract}
                inputs={connectedInputs}
                calibration={calibration}
                riskTolerance={riskTolerance}
                lambdaAversao={lambdaAversao}
                advancedConfig={advancedConfig}
                bayesianProfile={selectedAnimalBayesianProfile}
              />
            </motion.div>
          )}

          {/* ================================================================
              TAB 3: CURVA DO LOTE (MACRO)
              ================================================================ */}
          {subTab === 'lote' && (
            <motion.div
              key="lote"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-5"
            >
              <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Portfólio do Lote</span>
                  <h3 className="text-sm font-bold text-white">{activeLot.name} ({filteredAnimals.length} cabeças)</h3>
                </div>
                <div className="flex flex-wrap items-center gap-6 font-mono tabular-nums">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block font-sans">Peso Médio Entrada</span>
                    <span className="font-bold text-white">
                      {(filteredAnimals.reduce((s, a) => s + a.pesoEntrada, 0) / (filteredAnimals.length || 1)).toFixed(1)} kg
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block font-sans">t* Ótimo do Lote</span>
                    <span className="font-bold text-emerald-400">{lotOptimalDay} dias</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block font-sans">Meta Peso Vivo</span>
                    <span className="font-bold text-amber-400">{userTargetWeight} kg</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Tecidos Médios do Lote (EGS, AOL, IMF)</h3>
                    <span className="text-[10px] text-slate-400">Observado + Projeção P10–P90</span>
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={processedLoteProfitCurveData} margin={{ top: 10, right: 20, left: -5, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#131c2e" />
                        <XAxis dataKey="dia" stroke="#475569" tick={{ fontSize: 9 }} />
                        <YAxis yAxisId="left" stroke="#10b981" tick={{ fontSize: 9 }} />
                        <YAxis yAxisId="right" orientation="right" stroke="#3b82f6" tick={{ fontSize: 9 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '10px', fontSize: '11px' }} />
                        <Legend verticalAlign="top" height={32} iconType="circle" wrapperStyle={{ fontSize: 10 }} />
                        <Area yAxisId="left" type="monotone" dataKey="egs_range" stroke="none" fill="#10b981" fillOpacity={0.12} legendType="none" connectNulls />
                        <Area yAxisId="right" type="monotone" dataKey="aol_range" stroke="none" fill="#3b82f6" fillOpacity={0.12} legendType="none" connectNulls />
                        <Line yAxisId="left" type="monotone" dataKey="egs_real" stroke="#10b981" strokeWidth={2.5} name="EGS Média (mm)" dot={false} connectNulls />
                        <Line yAxisId="left" type="monotone" dataKey="egs_estimada" stroke="#10b981" strokeDasharray="4 4" strokeWidth={2} legendType="none" dot={false} connectNulls />
                        <Line yAxisId="right" type="monotone" dataKey="aol_real" stroke="#3b82f6" strokeWidth={2.5} name="AOL Média (cm²)" dot={false} connectNulls />
                        <Line yAxisId="right" type="monotone" dataKey="aol_estimada" stroke="#3b82f6" strokeDasharray="4 4" strokeWidth={2} legendType="none" dot={false} connectNulls />
                        <Line yAxisId="left" type="monotone" dataKey="imf_real" stroke="#eab308" strokeWidth={2} name="IMF Médio (%)" dot={false} connectNulls />
                        <Line yAxisId="left" type="monotone" dataKey="imf_estimada" stroke="#eab308" strokeDasharray="4 4" strokeWidth={2} legendType="none" dot={false} connectNulls />
                        <ReferenceLine yAxisId="left" x={lotOptimalDay} stroke="#10b981" strokeDasharray="3 3" label={{ value: `Ótimo (${lotOptimalDay}d)`, fill: '#10b981', fontSize: 9 }} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Peso Médio Coletivo do Lote</h3>
                    <span className="text-[10px] text-amber-400 font-mono">Meta: {userTargetWeight} kg</span>
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={processedLoteProfitCurveData} margin={{ top: 10, right: 20, left: 5, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#131c2e" />
                        <XAxis dataKey="dia" stroke="#475569" tick={{ fontSize: 9 }} />
                        <YAxis domain={['auto', 'auto']} stroke="#94a3b8" tick={{ fontSize: 9 }} unit=" kg" />
                        <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '10px', fontSize: '11px' }} />
                        <Area type="monotone" dataKey="peso_range" stroke="none" fill="#10b981" fillOpacity={0.12} legendType="none" connectNulls />
                        <Line type="monotone" dataKey="peso_real" stroke="#10b981" strokeWidth={2.5} name="Peso Médio Observado (kg)" dot={false} connectNulls />
                        <Line type="monotone" dataKey="peso_estimado" stroke="#10b981" strokeDasharray="4 4" strokeWidth={2.5} name="Peso Médio Projetado (kg)" dot={false} connectNulls />
                        <Line type="monotone" dataKey="peso_pesagem_real" stroke="transparent" name="Pesagem Real" dot={{ stroke: '#3b82f6', strokeWidth: 2, r: 4, fill: '#60a5fa' }} />
                        <ReferenceLine y={userTargetWeight} stroke="#f59e0b" strokeDasharray="3 3" />
                        <ReferenceLine x={lotOptimalDay} stroke="#10b981" strokeDasharray="3 3" label={{ value: `Ótimo (${lotOptimalDay}d)`, fill: '#10b981', fontSize: 9 }} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Lucro Médio do Lote (R$/ani vs DOF)</h3>
                    <span className="text-[10px] text-slate-400">Intervalo P10–P90</span>
                  </div>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={loteProfitCurveData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#131c2e" />
                        <XAxis dataKey="dia" stroke="#475569" tick={{ fontSize: 9 }} />
                        <YAxis stroke="#94a3b8" tick={{ fontSize: 9 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '10px', fontSize: '11px' }} />
                        <ReferenceLine x={lotOptimalDay} stroke="#10b981" strokeDasharray="3 3" label={{ value: `Ótimo (${lotOptimalDay}d)`, fill: '#10b981', fontSize: 9 }} />
                        <Area type="monotone" dataKey="lucroP90" stroke="transparent" fill="#10b981" fillOpacity={0.07} name="Teto P90 (R$)" />
                        <Area type="monotone" dataKey="lucroMedio" stroke="#10b981" strokeWidth={2.5} fill="#10b981" fillOpacity={0.14} name="Lucro Médio (R$/ani)" />
                        <Area type="monotone" dataKey="lucroP10" stroke="transparent" fill="#f87171" fillOpacity={0.07} name="Piso P10 (R$)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Probabilidade de Prejuízo do Lote (%)</h3>
                    <span className="text-[10px] text-slate-400">LHS + Cópula ({copulaType})</span>
                  </div>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={loteProfitCurveData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#131c2e" />
                        <XAxis dataKey="dia" stroke="#475569" tick={{ fontSize: 9 }} />
                        <YAxis stroke="#f87171" tick={{ fontSize: 9 }} unit="%" />
                        <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '10px', fontSize: '11px' }} />
                        <ReferenceLine x={lotOptimalDay} stroke="#10b981" strokeDasharray="3 3" label={{ value: `Ótimo (${lotOptimalDay}d)`, fill: '#10b981', fontSize: 9 }} />
                        <ReferenceLine y={riskTolerance * 100} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: `Limite ${(riskTolerance * 100).toFixed(0)}%`, fill: '#f59e0b', fontSize: 9, position: 'insideTopRight' }} />
                        <Line type="monotone" dataKey="probabilidadePrejuizo" stroke="#f87171" strokeWidth={2.5} name="Risco (%)" dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {loteAnimal && loteLHS && (
                <RecommendationDriversCard
                  animal={loteAnimal}
                  projection={loteProjection}
                  lhsResult={loteLHS}
                  contract={activeContract}
                  inputs={connectedInputs}
                  calibration={calibration}
                  riskTolerance={riskTolerance}
                  lambdaAversao={lambdaAversao}
                  isLot={true}
                  advancedConfig={advancedConfig}
                />
              )}
            </motion.div>
          )}

          {/* ================================================================
              TAB 4: LOTE E ANIMAIS (MANEJO & EXTRAPOLAÇÃO)
              ================================================================ */}
          {subTab === 'manejo' && (
            <motion.div
              key="manejo"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-5"
            >
              {/* Bloco 1: Parâmetros do Lote + Cadastro Animal */}
              <div className="bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:divide-x divide-slate-800/70">
                <div className="space-y-4">
                  <div className="border-b border-slate-800/80 pb-2.5">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">1. Parâmetros Operacionais do Lote</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Defina dieta, equipe técnica e GMD alvo aplicados a todos os animais deste lote.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Nome do Lote</label>
                      <input
                        type="text"
                        value={activeLot.name}
                        onChange={(e) => handleUpdateLotField('name', e.target.value)}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Descrição</label>
                      <input
                        type="text"
                        value={activeLot.description}
                        onChange={(e) => handleUpdateLotField('description', e.target.value)}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Início Confinamento</label>
                      <input
                        type="date"
                        value={activeLot.dataInicioConfinamento}
                        onChange={(e) => handleUpdateLotField('dataInicioConfinamento', e.target.value)}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-1.5 text-white font-mono focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Data Mensuração</label>
                      <input
                        type="date"
                        value={activeLot.dataMensuracao}
                        onChange={(e) => handleUpdateLotField('dataMensuracao', e.target.value)}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-1.5 text-white font-mono focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Operador RTU</label>
                      <input
                        type="text"
                        value={activeLot.operador}
                        onChange={(e) => handleUpdateLotField('operador', e.target.value)}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Aparelho Ultrassom</label>
                      <input
                        type="text"
                        value={activeLot.marcaEquipamento}
                        onChange={(e) => handleUpdateLotField('marcaEquipamento', e.target.value)}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">GMD Médio Alvo (kg/d)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={activeLot.gmdMedioAlvo}
                        onChange={(e) => handleUpdateLotField('gmdMedioAlvo', Number(e.target.value))}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-1.5 text-white font-mono focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Dieta Associada</label>
                      <input
                        type="text"
                        value={activeLot.dietaNome}
                        onChange={(e) => handleUpdateLotField('dietaNome', e.target.value)}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:border-emerald-500 outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4 lg:pl-6">
                  <div className="border-b border-slate-800/80 pb-2.5">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                      2. {editingAnimalId ? `Editar Animal (${editingAnimalId})` : 'Cadastrar Animal no Lote'}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Registre brinco, grupo genético, sexo, porte e peso de entrada.</p>
                  </div>

                  <form onSubmit={handleAddAnimal} className="space-y-3 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">RFID / Brinco</label>
                      <input
                        type="text"
                        disabled={!!editingAnimalId}
                        placeholder="Ex: RFID-1009"
                        value={newAnimalId}
                        onChange={(e) => setNewAnimalId(e.target.value)}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-1.5 text-white font-mono uppercase focus:border-emerald-500 outline-none disabled:opacity-50"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Raça</label>
                        <select
                          value={newAnimalRaca}
                          onChange={(e) => setNewAnimalRaca(e.target.value as any)}
                          className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-2.5 py-1.5 text-white outline-none cursor-pointer"
                        >
                          <option value="nelore">Nelore (Zebuíno)</option>
                          <option value="cruzamento">Cruzamento F1</option>
                          <option value="holandes">Holandês / Taurino</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Sexo</label>
                        <select
                          value={newAnimalSexo}
                          onChange={(e) => setNewAnimalSexo(e.target.value as any)}
                          className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-2.5 py-1.5 text-white outline-none cursor-pointer"
                        >
                          <option value="macho">Macho Castrado</option>
                          <option value="inteiro">Macho Inteiro</option>
                          <option value="femea">Fêmea</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Porte (Frame)</label>
                        <select
                          value={newAnimalFrame}
                          onChange={(e) => setNewAnimalFrame(e.target.value as any)}
                          className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-2.5 py-1.5 text-white outline-none cursor-pointer"
                        >
                          <option value="pequeno">Pequeno</option>
                          <option value="medio">Médio</option>
                          <option value="grande">Grande</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Peso Entrada (kg)</label>
                        <input
                          type="number"
                          value={newAnimalPesoEntrada}
                          onChange={(e) => setNewAnimalPesoEntrada(Number(e.target.value))}
                          className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-1.5 text-white font-mono focus:border-emerald-500 outline-none"
                        />
                      </div>
                    </div>
                    <label className="flex items-center gap-2 text-slate-300 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={newAnimalIsAmostra}
                        onChange={(e) => setNewAnimalIsAmostra(e.target.checked)}
                        className="accent-emerald-500 w-4 h-4"
                      />
                      <span>Incluir no grupo de amostragem RTU</span>
                    </label>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="submit"
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg cursor-pointer transition-colors"
                      >
                        {editingAnimalId ? 'Salvar Alterações' : 'Adicionar Animal'}
                      </button>
                      {editingAnimalId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAnimalId(null);
                            setNewAnimalId('');
                            setNewAnimalIsAmostra(false);
                          }}
                          className="px-3 py-2 bg-slate-800 text-slate-300 rounded-lg cursor-pointer"
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              </div>

              {/* Bloco 2: Tabela de Animais + Extrapolação por Amostragem */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-[#0e1422] p-4 rounded-xl border border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Animais no Lote ({filteredAnimals.length})</h3>
                    <span className="text-[11px] text-slate-400">
                      Amostras marcadas: {filteredAnimals.filter(a => a.isAmostra).length}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="text-[10px] text-slate-400 uppercase border-b border-slate-800">
                          <th className="p-2">RFID</th>
                          <th className="p-2">Perfil</th>
                          <th className="p-2 text-right">Entrada</th>
                          <th className="p-2 text-center">Últ. RTU (AOL/EGS/IMF)</th>
                          <th className="p-2 text-center">Amostra</th>
                          <th className="p-2 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {filteredAnimals.map(a => {
                          const latest = a.exames[a.exames.length - 1];
                          return (
                            <tr key={a.id} className="hover:bg-slate-800/20">
                              <td className="p-2 font-mono font-bold text-white">{a.id}</td>
                              <td className="p-2 text-slate-300 capitalize">{a.raca} • {a.sexo}</td>
                              <td className="p-2 text-right font-mono tabular-nums text-slate-300">{a.pesoEntrada} kg</td>
                              <td className="p-2 text-center font-mono text-[11px] text-emerald-300">
                                {latest ? `${latest.aol.toFixed(1)} / ${latest.egs.toFixed(1)} / ${latest.imf.toFixed(1)}` : '—'}
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="checkbox"
                                  checked={!!a.isAmostra}
                                  onChange={() => handleToggleAnimalSample(a.id)}
                                  className="accent-emerald-500 w-3.5 h-3.5 cursor-pointer"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedAnimalId(a.id);
                                      setSubTab('animal');
                                    }}
                                    className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] cursor-pointer"
                                  >
                                    Ficha
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditAnimal(a)}
                                    className="p-1 text-slate-400 hover:text-emerald-400 cursor-pointer"
                                    title="Editar"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAnimal(a.id)}
                                    className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                                    title="Excluir"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="border-b border-slate-800/80 pb-2.5">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider">Extrapolação por Amostragem RTU</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Escaneie apenas uma amostra representativa (≥ 15%) para calibrar o lote inteiro.
                      </p>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      O algoritmo compara o último exame real de cada animal da amostra contra o valor previsto pela curva teórica <strong className="text-white">NASEM 2016</strong> naquele exato dia de cocho, derivando fatores proporcionais de AOL, EGS, IMF e GMD para todo o curral.
                    </p>
                    <div className="grid grid-cols-2 gap-3 text-center">
                      <div className="p-3 bg-[#090e1a] rounded-lg border border-slate-800/80">
                        <span className="text-[10px] text-slate-400 uppercase block">Amostra / Lote</span>
                        <span className="text-lg font-mono font-bold text-emerald-400 tabular-nums">
                          {filteredAnimals.filter(a => a.isAmostra).length} / {filteredAnimals.length}
                        </span>
                      </div>
                      <div className="p-3 bg-[#090e1a] rounded-lg border border-slate-800/80">
                        <span className="text-[10px] text-slate-400 uppercase block">Cobertura</span>
                        <span className="text-lg font-mono font-bold text-white tabular-nums">
                          {filteredAnimals.length > 0
                            ? Math.round((filteredAnimals.filter(a => a.isAmostra).length / filteredAnimals.length) * 100)
                            : 0}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleExtrapolateSample}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" /> Extrapolar Amostra para o Lote
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================================================================
              TAB 5: NOVO EXAME ULTRASSOM
              ================================================================ */}
          {subTab === 'new_exam' && (
            <motion.div
              key="new_exam"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-5"
            >
              <div className="lg:col-span-5 bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 space-y-4">
                <div className="border-b border-slate-800/80 pb-2.5">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Registrar Medição RTU</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Os exames ancoram imediatamente a curva NASEM do animal.</p>
                </div>

                <form onSubmit={handleAddExam} className="space-y-3 text-xs">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Animal do Lote</label>
                    <select
                      value={examAnimalId}
                      onChange={(e) => setExamAnimalId(e.target.value)}
                      className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 outline-none cursor-pointer"
                    >
                      {filteredAnimals.map(a => (
                        <option key={a.id} value={a.id}>
                          {a.id} ({a.raca.toUpperCase()} • {a.sexo})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Dia de Cocho (DOF)</label>
                      <input
                        type="number"
                        min={0}
                        value={examDia}
                        onChange={(e) => setExamDia(Number(e.target.value))}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Peso na Balança (kg)</label>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        value={examPeso}
                        onChange={(e) => setExamPeso(Number(e.target.value))}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">EGS (mm)</label>
                      <input
                        type="number"
                        step="0.1"
                        min={0.1}
                        value={examEgs}
                        onChange={(e) => setExamEgs(Number(e.target.value))}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">AOL (cm²)</label>
                      <input
                        type="number"
                        step="0.1"
                        min={15}
                        value={examAol}
                        onChange={(e) => setExamAol(Number(e.target.value))}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">IMF (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        min={0.1}
                        value={examImf}
                        onChange={(e) => setExamImf(Number(e.target.value))}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Operador</label>
                      <input
                        type="text"
                        value={examTecnico}
                        onChange={(e) => setExamTecnico(e.target.value)}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-white focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Equipamento</label>
                      <input
                        type="text"
                        value={examEquipamento}
                        onChange={(e) => setExamEquipamento(e.target.value)}
                        className="w-full bg-[#090e1a] border border-slate-800 rounded-lg px-3 py-2 text-white focus:border-emerald-500 outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!examAnimalId}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold rounded-lg flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Save className="w-4 h-4" /> Salvar Exame no Prontuário
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Histórico do Animal</h3>
                  {selectedExamAnimal && (
                    <span className="font-mono text-xs text-emerald-400 font-bold">{selectedExamAnimal.id}</span>
                  )}
                </div>

                {!selectedExamAnimal || selectedExamAnimal.exames.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 bg-[#090e1a] rounded-xl border border-slate-800/80">
                    Nenhum exame registrado para este animal.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-[#090e1a]">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="text-[10px] text-slate-400 uppercase border-b border-slate-800">
                          <th className="p-2.5">DOF</th>
                          <th className="p-2.5">Data</th>
                          <th className="p-2.5 text-right">AOL (cm²)</th>
                          <th className="p-2.5 text-right">EGS (mm)</th>
                          <th className="p-2.5 text-right">IMF (%)</th>
                          <th className="p-2.5 text-right">Peso (kg)</th>
                          <th className="p-2.5">Operador</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono">
                        {selectedExamAnimal.exames.map(ex => (
                          <tr key={ex.id}>
                            <td className="p-2.5 font-bold text-white">{ex.diaDeCocho} d</td>
                            <td className="p-2.5 text-slate-400">{ex.dataExame}</td>
                            <td className="p-2.5 text-right text-blue-300 font-bold">{ex.aol.toFixed(1)}</td>
                            <td className="p-2.5 text-right text-emerald-400 font-bold">{ex.egs.toFixed(1)}</td>
                            <td className="p-2.5 text-right text-amber-300 font-bold">{ex.imf.toFixed(2)}</td>
                            <td className="p-2.5 text-right text-slate-300">{ex.peso ? `${ex.peso}` : '—'}</td>
                            <td className="p-2.5 text-slate-400 font-sans">{ex.tecnicoId}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ================================================================
              TAB 6: MERCADO FUTURO, GIRO DE BAIA, CONTRATO & MOTOR LHS
              ================================================================ */}
          {subTab === 'simulation' && (
            <motion.div
              key="simulation"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <UltrasoundDecisionConfigPanel
                inputs={connectedInputs}
                contract={contract}
                setContract={setContract}
                syncArrobaWithParams={syncArrobaWithParams}
                setSyncArrobaWithParams={setSyncArrobaWithParams}
                futuresConfig={futuresConfig}
                setFuturesConfig={setFuturesConfig}
                bayTurnoverConfig={effectiveBayTurnover}
                setBayTurnoverConfig={setBayTurnoverConfig}
                bayAutoSync={bayAutoSync}
                setBayAutoSync={setBayAutoSync}
                useBayesianIndividual={useBayesianIndividual}
                setUseBayesianIndividual={setUseBayesianIndividual}
                useUserRiskParams={useUserRiskParams}
                setUseUserRiskParams={setUseUserRiskParams}
                useThermalStress={useThermalStress}
                setUseThermalStress={setUseThermalStress}
                lhsIterations={lhsIterations}
                setLhsIterations={setLhsIterations}
                simSeed={simSeed}
                setSimSeed={setSimSeed}
                lambdaAversao={lambdaAversao}
                setLambdaAversao={setLambdaAversao}
                riskTolerance={riskTolerance}
                setRiskTolerance={setRiskTolerance}
                copulaType={copulaType}
                setCopulaType={setCopulaType}
                marketPrices={marketPrices}
                lotStartDate={activeLot?.dataInicioConfinamento}
              />
            </motion.div>
          )}

          {/* ================================================================
              TAB 7: CALIBRAÇÃO & ROMANEIO REAL
              ================================================================ */}
          {subTab === 'calibration' && (
            <motion.div
              key="calibration"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-5"
            >
              {calibration.driftDetected && (
                <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start gap-3 text-xs">
                  <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-rose-300">Desvio Sistemático Detectado (MAE &gt; 12 kg)</h4>
                    <p className="text-rose-300/80 mt-0.5">
                      O erro médio de carcaça quente superou 12 kg frente ao romaneio real. Os multiplicadores foram recalibrados automaticamente.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Painel de Multiplicadores e Controles */}
                <div className="bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 space-y-4 text-xs">
                  <div className="border-b border-slate-800/80 pb-2.5">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Multiplicadores Ativos</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Ajustam o modelo NASEM à realidade da fazenda.</p>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#060912] rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setAutoCalibrate(true);
                        recalibrateWithCarcassData(animals, false);
                      }}
                      className={`py-1.5 rounded font-semibold text-[11px] cursor-pointer ${
                        autoCalibrate ? 'bg-emerald-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      Automática
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoCalibrate(false)}
                      className={`py-1.5 rounded font-semibold text-[11px] cursor-pointer ${
                        !autoCalibrate ? 'bg-amber-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      Manual
                    </button>
                  </div>

                  <div className="space-y-2 font-mono tabular-nums bg-[#090e1a] p-3 rounded-lg border border-slate-800/80">
                    <div className="flex justify-between">
                      <span className="text-slate-400">GMD:</span>
                      <span className="text-emerald-400 font-bold">{calibration.multiplierGmd.toFixed(2)}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">EGS:</span>
                      <span className="text-emerald-400 font-bold">{calibration.multiplierEgs.toFixed(2)}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">AOL / IMF:</span>
                      <span className="text-teal-300 font-bold">
                        {(calibration.multiplierAol ?? 1).toFixed(2)}x / {(calibration.multiplierImf ?? 1).toFixed(2)}x
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Rendimento:</span>
                      <span className="text-emerald-400 font-bold">{calibration.multiplierRendimento.toFixed(2)}x</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 font-mono tabular-nums text-[11px] pt-2 border-t border-slate-800/80">
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">MAE Carcaça:</span>
                      <span className="text-white font-bold">{calibration.maeCarcaca.toFixed(1)} kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">RMSE EGS:</span>
                      <span className="text-white font-bold">{calibration.rmseEgs.toFixed(2)} mm</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans">Viés Médio (Proj − Real):</span>
                      <span className="text-white font-bold">
                        {calibration.biasGeral > 0 ? '+' : ''}
                        {calibration.biasGeral.toFixed(1)} kg
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => recalibrateWithCarcassData(animals, true)}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Calibrar c/ Romaneio Real
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLotAolMultiplier(calibration.multiplierAol ?? 1.0);
                        setLotEgsMultiplier(calibration.multiplierEgs ?? 1.0);
                        setLotImfMultiplier(calibration.multiplierImf ?? 1.0);
                        setLotGmdMultiplier(calibration.multiplierGmd ?? 1.0);
                        setIsLotCalibratorOpen(true);
                      }}
                      className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Sliders className="w-3.5 h-3.5 text-amber-400" /> Ajuste Fino Manual
                    </button>
                    <button
                      type="button"
                      onClick={handleResetCalibrationToBase}
                      className="w-full py-1.5 bg-[#090e1a] hover:bg-slate-800 text-slate-400 border border-slate-800 rounded-lg text-[11px] cursor-pointer transition-colors"
                    >
                      Resetar para Base NASEM (1.00x)
                    </button>
                  </div>
                </div>

                {/* Gráfico Bland-Altman Real */}
                <div className="lg:col-span-2 bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                    <div>
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider">Concordância Bland-Altman (EGS Modelo vs Frigorífico)</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Calculado sobre os {blandAltman.sampleSize} animal(is) com romaneio real cadastrado.
                      </p>
                    </div>
                    {blandAltman.sampleSize >= 2 && (
                      <span className="text-[11px] font-mono text-slate-300 tabular-nums">
                        Viés {blandAltman.meanBias >= 0 ? '+' : ''}{blandAltman.meanBias.toFixed(2)} mm | LoA [{blandAltman.loaLower.toFixed(2)}, {blandAltman.loaUpper.toFixed(2)}]
                      </span>
                    )}
                  </div>

                  {blandAltman.sampleSize === 0 ? (
                    <div className="h-64 flex items-center justify-center bg-[#090e1a] rounded-xl border border-slate-800/80 text-xs text-slate-400 text-center p-6">
                      Cadastre ao menos 2 abates reais na tabela de romaneio abaixo para gerar a análise de concordância Bland-Altman.
                    </div>
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 15, right: 25, left: -10, bottom: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#131c2e" />
                          <XAxis type="number" dataKey="media" name="Média (mm)" stroke="#475569" tick={{ fontSize: 9 }} unit=" mm" />
                          <YAxis type="number" dataKey="diferenca" name="Diferença (Proj − Frig)" stroke="#475569" tick={{ fontSize: 9 }} unit=" mm" />
                          <Tooltip
                            cursor={{ strokeDasharray: '3 3' }}
                            content={({ active, payload }) => {
                              if (!active || !payload || !payload.length) return null;
                              const pt = payload[0].payload;
                              return (
                                <div className="bg-[#090d16] border border-slate-800 p-2.5 rounded-lg text-[11px] space-y-1">
                                  <div className="font-bold text-white font-mono">{pt.animalId}</div>
                                  <div className="text-slate-300">Projetado: {pt.medidaRTU} mm • Real: {pt.medidaFrig} mm</div>
                                  <div className="text-emerald-400 font-mono">Diferença: {pt.diferenca >= 0 ? '+' : ''}{pt.diferenca} mm</div>
                                </div>
                              );
                            }}
                          />
                          <ReferenceLine y={blandAltman.meanBias} stroke="#3b82f6" strokeWidth={2} label={{ value: `Viés (${blandAltman.meanBias}mm)`, fill: '#3b82f6', fontSize: 9 }} />
                          {blandAltman.sampleSize >= 2 && (
                            <>
                              <ReferenceLine y={blandAltman.loaUpper} stroke="#ef4444" strokeDasharray="3 3" label={{ value: `+1.96 DP (${blandAltman.loaUpper})`, fill: '#ef4444', fontSize: 9 }} />
                              <ReferenceLine y={blandAltman.loaLower} stroke="#ef4444" strokeDasharray="3 3" label={{ value: `-1.96 DP (${blandAltman.loaLower})`, fill: '#ef4444', fontSize: 9 }} />
                            </>
                          )}
                          <Scatter name="Abates Reais" data={blandAltman.points} fill="#10b981" />
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>

              {/* Tabela de Romaneio */}
              <div className="bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Romaneio de Abate — {activeLot.name}</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Compare a carcaça real entregue no frigorífico com a projeção do modelo no mesmo dia de cocho.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const semAbate = filteredAnimals.find(a => !a.abateReal);
                      setCarcassAnimalId(semAbate?.id || filteredAnimals[0]?.id || '');
                      setCarcassPesoReal(255);
                      setCarcassEgsReal(4.2);
                      setCarcassImfReal(2.2);
                      setCarcassPhReal(5.6);
                      setCarcassDiasCocho(maxExamDiaLote || 90);
                      setEditingCarcassAnimalId(null);
                      setIsCarcassModalOpen(true);
                    }}
                    className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Lançar Carcaça Real
                  </button>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-[#090e1a]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="text-[10px] text-slate-400 uppercase border-b border-slate-800">
                        <th className="p-3">RFID</th>
                        <th className="p-3">DOF</th>
                        <th className="p-3 text-right">EGS Proj.</th>
                        <th className="p-3 text-right">EGS Real</th>
                        <th className="p-3 text-right">PCQ Est.</th>
                        <th className="p-3 text-right">PCQ Real</th>
                        <th className="p-3 text-center">pH 24h</th>
                        <th className="p-3 text-right">IMF Real</th>
                        <th className="p-3 text-center">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums">
                      {filteredAnimals.map(a => {
                        const real = a.abateReal;
                        const dof = real?.diasDeCocho ?? (maxExamDiaLote || connectedInputs.tempoAlimentacao);
                        const baseCalib: RTUModelCalibration = {
                          version: 'base', multiplierGmd: 1, multiplierEgs: 1, multiplierRendimento: 1,
                          maeCarcaca: 0, rmseEgs: 0, biasGeral: 0, driftDetected: false
                        };
                        const proj = projectAnimalGrowth(a, connectedInputs, activeContract, baseCalib, dof, undefined, undefined, {
                          useBayesianIndividual: false,
                          useThermalStress
                        });
                        const pt = findNearestByDay(proj, dof) || proj[proj.length - 1];
                        const rc = computeDynamicCarcassYield(dof, connectedInputs, baseCalib);
                        const pcqProj = pt.peso * (1 - (connectedInputs.quebraPesoTransportePerc || 0) / 100) * (rc / 100);
                        const egsRealVal = real ? getSlaughterEgsValue(real) : null;

                        return (
                          <tr key={a.id} className="hover:bg-slate-800/20">
                            <td className="p-3 font-bold text-white">{a.id}</td>
                            <td className="p-3 text-slate-400">{real ? `${dof} d` : 'No cocho'}</td>
                            <td className="p-3 text-right text-slate-400">{pt.egs.toFixed(1)} mm</td>
                            <td className="p-3 text-right text-emerald-400 font-bold">
                              {egsRealVal !== null ? `${egsRealVal.toFixed(1)} mm` : '—'}
                            </td>
                            <td className="p-3 text-right text-slate-400">{pcqProj.toFixed(1)} kg</td>
                            <td className="p-3 text-right text-white font-bold">
                              {real ? `${real.pesoCarcacaQuenteReal.toFixed(1)} kg` : '—'}
                            </td>
                            <td className="p-3 text-center">
                              {real ? (
                                <span className={real.pHReal <= 5.8 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                                  {real.pHReal.toFixed(2)}
                                </span>
                              ) : '—'}
                            </td>
                            <td className="p-3 text-right text-slate-300">{real ? `${real.imfFrigorificoPerc.toFixed(2)}%` : '—'}</td>
                            <td className="p-3 text-center font-sans">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedAnimalId(a.id);
                                    setSubTab('animal');
                                  }}
                                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                                  title="Ver curva individual"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {real ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCarcassAnimalId(a.id);
                                        setCarcassPesoReal(real.pesoCarcacaQuenteReal);
                                        setCarcassEgsReal(getSlaughterEgsValue(real));
                                        setCarcassImfReal(real.imfFrigorificoPerc);
                                        setCarcassPhReal(real.pHReal);
                                        setCarcassDiasCocho(real.diasDeCocho ?? 90);
                                        setEditingCarcassAnimalId(a.id);
                                        setIsCarcassModalOpen(true);
                                      }}
                                      className="p-1 text-slate-400 hover:text-teal-400 cursor-pointer"
                                      title="Editar romaneio"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteCarcassInfo(a.id)}
                                      className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                                      title="Remover romaneio"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCarcassAnimalId(a.id);
                                      setCarcassPesoReal(Math.round(pcqProj * 10) / 10);
                                      setCarcassEgsReal(Math.round(pt.egs * 10) / 10);
                                      setCarcassImfReal(Math.round(pt.imf * 100) / 100);
                                      setCarcassPhReal(5.6);
                                      setCarcassDiasCocho(dof);
                                      setEditingCarcassAnimalId(null);
                                      setIsCarcassModalOpen(true);
                                    }}
                                    className="px-2 py-0.5 bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 rounded text-[11px] font-semibold cursor-pointer"
                                  >
                                    Lançar
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Log de Auditoria */}
              <div className="bg-[#0e1422] p-5 rounded-xl border border-slate-800/80 space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-800/80 pb-2.5">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Histórico de Auditoria</h3>
                </div>
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1 text-xs">
                  {auditLogs.length === 0 ? (
                    <p className="text-slate-500 text-center py-4">Nenhum evento registrado nesta sessão.</p>
                  ) : (
                    auditLogs.map(log => (
                      <div key={log.id} className="p-2.5 bg-[#090e1a] rounded-lg border border-slate-800/80 flex items-center justify-between gap-4">
                        <div>
                          <span className="text-slate-200 font-medium block">{log.dadosSalvos}</span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            Lote: {log.loteId} • Modelo: {log.versaoModelo}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono shrink-0">{log.timestamp}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ====================================================================
          MODAIS IN-APP
          ==================================================================== */}
      <AnimatePresence>
        {/* MODAL: REGISTRAR NOVO EXAME RTU (CORRIGIDO E COMPLETO) */}
        {isAddingExam && (
          <div key="modal-add-exam" className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0b1120] border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl text-left"
            >
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <h3 className="text-sm font-display font-bold text-white">Registrar Novo Exame RTU</h3>
                <button
                  type="button"
                  onClick={() => setIsAddingExam(false)}
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddExam} className="space-y-3 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Animal</label>
                  <select
                    value={examAnimalId}
                    onChange={(e) => setExamAnimalId(e.target.value)}
                    className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 outline-none"
                  >
                    {filteredAnimals.map(a => (
                      <option key={a.id} value={a.id}>{a.id} ({a.raca.toUpperCase()})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Dia de Cocho</label>
                    <input
                      type="number"
                      min={0}
                      value={examDia}
                      onChange={(e) => setExamDia(Number(e.target.value))}
                      className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Peso (kg)</label>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={examPeso}
                      onChange={(e) => setExamPeso(Number(e.target.value))}
                      className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">AOL (cm²)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={15}
                      value={examAol}
                      onChange={(e) => setExamAol(Number(e.target.value))}
                      className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">EGS (mm)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={0.1}
                      value={examEgs}
                      onChange={(e) => setExamEgs(Number(e.target.value))}
                      className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">IMF (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={0.1}
                      value={examImf}
                      onChange={(e) => setExamImf(Number(e.target.value))}
                      className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Operador</label>
                    <input
                      type="text"
                      value={examTecnico}
                      onChange={(e) => setExamTecnico(e.target.value)}
                      className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-2 text-white focus:border-emerald-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Aparelho RTU</label>
                    <input
                      type="text"
                      value={examEquipamento}
                      onChange={(e) => setExamEquipamento(e.target.value)}
                      className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-2 text-white focus:border-emerald-500 outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg cursor-pointer transition-colors"
                >
                  Salvar Exame no Prontuário
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {/* MODAL: AJUSTE FINO MANUAL */}
        {isLotCalibratorOpen && (
          <div key="modal-lot-calibrator" className="fixed inset-0 bg-[#02050b]/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4" id="tour-desktop-ultrasound-panel">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0b1120] border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl text-left"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-display font-bold text-white">Ajuste Fino de Multiplicadores</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Calibração manual aplicada ao lote {selectedLotId}.</p>
                </div>
                <button type="button" onClick={() => setIsLotCalibratorOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                {[
                  { label: 'Multiplicador AOL (Músculo)', val: lotAolMultiplier, set: setLotAolMultiplier },
                  { label: 'Multiplicador EGS (Gordura)', val: lotEgsMultiplier, set: setLotEgsMultiplier },
                  { label: 'Multiplicador IMF (Marmoreio)', val: lotImfMultiplier, set: setLotImfMultiplier },
                  { label: 'Multiplicador GMD (Ganho Peso)', val: lotGmdMultiplier, set: setLotGmdMultiplier }
                ].map(item => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300 font-semibold">{item.label}</span>
                      <span className="font-mono font-bold text-amber-400">{item.val.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0.75"
                      max="1.25"
                      step="0.01"
                      value={item.val}
                      onChange={(e) => item.set(Number(e.target.value))}
                      className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setLotAolMultiplier(1.0);
                    setLotEgsMultiplier(1.0);
                    setLotImfMultiplier(1.0);
                    setLotGmdMultiplier(1.0);
                  }}
                  className="px-3 py-2 text-slate-400 hover:text-white text-xs font-semibold cursor-pointer"
                >
                  Restaurar 1.00x
                </button>
                <div className="flex-1" />
                <button
                  type="button"
                  onClick={() => setIsLotCalibratorOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-200 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCalibration(prev => ({
                      ...prev,
                      version: `Manual (${selectedLotId})`,
                      multiplierAol: lotAolMultiplier,
                      multiplierEgs: lotEgsMultiplier,
                      multiplierImf: lotImfMultiplier,
                      multiplierGmd: lotGmdMultiplier
                    }));
                    setAuditLogs(prev => [
                      {
                        id: 'audit-manual-' + Date.now(),
                        timestamp: new Date().toLocaleString('pt-BR'),
                        usuarioId: 'Gerente Operacional',
                        loteId: selectedLotId,
                        hashEntradas: 'MANUAL-' + selectedLotId,
                        dadosSalvos: `Ajuste manual em ${selectedLotId}: AOL=${lotAolMultiplier.toFixed(2)}x, EGS=${lotEgsMultiplier.toFixed(2)}x, IMF=${lotImfMultiplier.toFixed(2)}x, GMD=${lotGmdMultiplier.toFixed(2)}x.`,
                        versaoModelo: `Manual (${selectedLotId})`,
                        versaoRegrasContrato: activeContract.id
                      },
                      ...prev
                    ]);
                    setNeedsCalibration(false);
                    setIsLotCalibratorOpen(false);
                    showRtuToast('Multiplicadores manuais aplicados.', 'success');
                  }}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg text-xs cursor-pointer"
                >
                  Aplicar
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* MODAL: CRIAR LOTE */}
        {isNewLotModalOpen && (
          <div key="modal-new-lot" className="fixed inset-0 bg-[#02050b]/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0b1120] border border-slate-800 rounded-2xl p-6 w-full max-w-lg space-y-4 shadow-2xl text-left"
            >
              <div className="flex items-start justify-between">
                <h3 className="text-sm font-display font-bold text-white">Criar Novo Lote</h3>
                <button type="button" onClick={() => setIsNewLotModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateLot} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">Código</label>
                    <input
                      type="text"
                      required
                      placeholder="LOTE-D"
                      value={newLotId}
                      onChange={(e) => setNewLotId(e.target.value)}
                      className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">Nome Comercial</label>
                    <input
                      type="text"
                      required
                      placeholder="Lote D - Angus"
                      value={newLotName}
                      onChange={(e) => setNewLotName(e.target.value)}
                      className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-bold text-slate-400 uppercase block mb-1">Descrição</label>
                  <input
                    type="text"
                    value={newLotDesc}
                    onChange={(e) => setNewLotDesc(e.target.value)}
                    className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">Início</label>
                    <input type="date" value={newLotInicio} onChange={(e) => setNewLotInicio(e.target.value)} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white font-mono" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">Mensuração</label>
                    <input type="date" value={newLotMensuracao} onChange={(e) => setNewLotMensuracao(e.target.value)} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white font-mono" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">GMD Alvo (kg/d)</label>
                    <input type="number" step="0.01" value={newLotGmd} onChange={(e) => setNewLotGmd(Number(e.target.value))} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white font-mono" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">Dieta</label>
                    <select
                      value={newLotDieta}
                      onChange={(e) => {
                        const d = availableDiets.find(item => item.name === e.target.value);
                        setNewLotDieta(e.target.value);
                        if (d) setNewLotGmd(d.gmd);
                      }}
                      className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white"
                    >
                      {availableDiets.map(d => (
                        <option key={d.name} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">Operador</label>
                    <input type="text" value={newLotOperador} onChange={(e) => setNewLotOperador(e.target.value)} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">Equipamento</label>
                    <input type="text" value={newLotEquipamento} onChange={(e) => setNewLotEquipamento(e.target.value)} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white" />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setIsNewLotModalOpen(false)} className="px-4 py-2 bg-slate-800 text-slate-200 rounded-lg font-semibold cursor-pointer">
                    Cancelar
                  </button>
                  <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg cursor-pointer">
                    Criar Lote
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* MODAL: EDITAR LOTE */}
        {isEditLotModalOpen && (
          <div key="modal-edit-lot" className="fixed inset-0 bg-[#02050b]/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0b1120] border border-slate-800 rounded-2xl p-6 w-full max-w-lg space-y-4 shadow-2xl text-left"
            >
              <div className="flex items-start justify-between">
                <h3 className="text-sm font-display font-bold text-white">Editar Lote ({selectedLotId})</h3>
                <button type="button" onClick={() => setIsEditLotModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSaveLotEdit} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-400 uppercase block mb-1">Nome Comercial</label>
                  <input type="text" required value={editLotName} onChange={(e) => setEditLotName(e.target.value)} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white" />
                </div>
                <div>
                  <label className="font-bold text-slate-400 uppercase block mb-1">Descrição</label>
                  <input type="text" value={editLotDesc} onChange={(e) => setEditLotDesc(e.target.value)} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">Operador</label>
                    <input type="text" value={editLotOperador} onChange={(e) => setEditLotOperador(e.target.value)} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">Equipamento</label>
                    <input type="text" value={editLotEquipamento} onChange={(e) => setEditLotEquipamento(e.target.value)} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">GMD Alvo (kg/d)</label>
                    <input type="number" step="0.01" value={editLotGmd} onChange={(e) => setEditLotGmd(Number(e.target.value))} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white font-mono" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">Dieta</label>
                    <input type="text" value={editLotDieta} onChange={(e) => setEditLotDieta(e.target.value)} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-1.5 text-white" />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setIsEditLotModalOpen(false)} className="px-4 py-2 bg-slate-800 text-slate-200 rounded-lg font-semibold cursor-pointer">
                    Cancelar
                  </button>
                  <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg cursor-pointer">
                    Salvar Alterações
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* MODAL: CARCAÇA REAL (ROMANEIO) */}
        {isCarcassModalOpen && (
          <div key="modal-carcass" className="fixed inset-0 bg-[#02050b]/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0b1120] border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl text-left"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-display font-bold text-white">
                    {editingCarcassAnimalId ? 'Editar Romaneio Real' : 'Lançar Carcaça Real (Frigorífico)'}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Estes valores validam e calibram o modelo NASEM.</p>
                </div>
                <button type="button" onClick={() => setIsCarcassModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveCarcassInfo} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-400 uppercase block mb-1">Animal</label>
                  <select
                    value={carcassAnimalId}
                    onChange={(e) => setCarcassAnimalId(e.target.value)}
                    disabled={!!editingCarcassAnimalId}
                    className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono disabled:opacity-60"
                  >
                    {animals.map(a => (
                      <option key={a.id} value={a.id}>{a.id} ({a.raca.toUpperCase()} • {a.pesoEntrada} kg)</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">Dias de Cocho (DOF)</label>
                    <input type="number" min={1} value={carcassDiasCocho} onChange={(e) => setCarcassDiasCocho(Number(e.target.value))} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">PCQ Real (kg)</label>
                    <input type="number" step="0.1" min={50} value={carcassPesoReal} onChange={(e) => setCarcassPesoReal(Number(e.target.value))} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-3 py-2 text-white font-mono" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">EGS Real (mm)</label>
                    <input type="number" step="0.1" min={0.1} value={carcassEgsReal} onChange={(e) => setCarcassEgsReal(Number(e.target.value))} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-2 py-2 text-white font-mono" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">IMF Real (%)</label>
                    <input type="number" step="0.01" min={0.1} value={carcassImfReal} onChange={(e) => setCarcassImfReal(Number(e.target.value))} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-2 py-2 text-white font-mono" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-400 uppercase block mb-1">pH 24h</label>
                    <input type="number" step="0.01" min={4.5} max={7.2} value={carcassPhReal} onChange={(e) => setCarcassPhReal(Number(e.target.value))} className="w-full bg-[#05070c] border border-slate-800 rounded-lg px-2 py-2 text-white font-mono" />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setIsCarcassModalOpen(false)} className="px-4 py-2 bg-slate-800 text-slate-200 rounded-lg font-semibold cursor-pointer">
                    Cancelar
                  </button>
                  <button type="submit" className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-lg cursor-pointer flex items-center gap-1.5">
                    <Save className="w-3.5 h-3.5" /> Salvar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* MODAL DE CONFIRMAÇÃO IN-APP */}
        {rtuConfirmConfig.isOpen && (
          <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#0d121f] border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4 text-left"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{rtuConfirmConfig.title}</h4>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">{rtuConfirmConfig.message}</p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setRtuConfirmConfig(prev => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 bg-slate-800 text-slate-200 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    rtuConfirmConfig.onConfirm();
                    setRtuConfirmConfig(prev => ({ ...prev, isOpen: false }));
                  }}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-xs cursor-pointer"
                >
                  Confirmar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* TOASTS */}
      {rtuToasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-[130] flex flex-col gap-2 max-w-sm pointer-events-none">
          {rtuToasts.map(t => (
            <div
              key={t.id}
              className={`pointer-events-auto px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md text-xs font-medium whitespace-pre-line flex items-start gap-2.5 ${
                t.type === 'error'
                  ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
                  : t.type === 'warning'
                  ? 'bg-amber-950/95 border-amber-500/40 text-amber-200'
                  : t.type === 'info'
                  ? 'bg-indigo-950/95 border-indigo-500/40 text-indigo-200'
                  : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
              }`}
            >
              <span className="flex-1 leading-relaxed">{t.message}</span>
              <button
                type="button"
                onClick={() => setRtuToasts(prev => prev.filter(item => item.id !== t.id))}
                className="text-current opacity-70 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
