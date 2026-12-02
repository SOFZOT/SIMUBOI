import React, { useState, useRef } from 'react';
import { 
  TrendingUp, 
  ArrowRight, 
  X, 
  ShieldCheck, 
  Cpu, 
  Scan
} from 'lucide-react';

interface CinematicStartupScreenProps {
  onStart: () => void;
  onLogin?: (email: string, pass: string) => void;
  onClose?: () => void;
  isModal?: boolean;
}

// Única cena de vídeo: Confinamento de bovinos de corte de grande porte com imagens aéreas de drone
const FEEDLOT_VIDEO_720P = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f1/ANZCO_Wakanui_feedlot_drone_footage.webm/ANZCO_Wakanui_feedlot_drone_footage.webm.720p.vp9.webm';
const FEEDLOT_VIDEO_DIRECT = 'https://upload.wikimedia.org/wikipedia/commons/f/f1/ANZCO_Wakanui_feedlot_drone_footage.webm';

export const CinematicStartupScreen: React.FC<CinematicStartupScreenProps> = ({ 
  onStart, 
  onLogin,
  onClose,
  isModal = false 
}) => {
  const [isEntering, setIsEntering] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const handleEnterSystem = () => {
    setIsEntering(true);
    setTimeout(() => {
      if (onLogin) {
        onLogin('produtor@simuboi.ufsm.br', '');
      } else {
        onStart();
      }
      if (onClose) onClose();
    }, 350);
  };

  return (
    <div 
      id="cinematic-startup-screen"
      className={`fixed inset-0 z-[1000] bg-black text-slate-100 font-sans select-none overflow-y-auto flex flex-col justify-between transition-opacity duration-500 ${
        isEntering ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* 1. ÚNICA CENA DE VÍDEO SEM IMAGEM SOBREPOSTA (Apenas o vídeo com 20% de transparência) */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <video
          ref={videoRef}
          key="single-feedlot-aerial-video"
          autoPlay
          playsInline
          muted
          loop
          preload="auto"
          className="absolute inset-0 w-full h-full object-cover"
          style={{ 
            opacity: 0.80, // Exatamente 20% de transparência (80% opacidade)
            filter: 'contrast(1.05) saturate(1.1)'
          }}
        >
          <source src={FEEDLOT_VIDEO_720P} type="video/webm" />
          <source src={FEEDLOT_VIDEO_DIRECT} type="video/webm" />
        </video>

        {/* Película sutil de 20% para manter contraste suave de leitura sobre o vídeo */}
        <div className="absolute inset-0 bg-black/20 pointer-events-none" />
      </div>

      {/* 2. BARRA SUPERIOR DISCRETA (Sem texto no canto esquerdo; apenas botão fechar quando for modal) */}
      <header className="relative z-20 w-full px-6 py-4 flex items-center justify-end">
        {isModal && onClose && (
          <button
            onClick={onClose}
            title="Fechar"
            className="p-2 rounded-xl bg-black/40 hover:bg-black/60 border border-white/10 text-slate-300 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </header>

      {/* 3. CARD CENTRAL COM DESTAQUE MÁXIMO PARA SIMUBOI, INFORMAÇÕES E BOTÃO DE ENTRADA */}
      <main className="relative z-20 flex-1 flex items-center justify-center px-4 sm:px-6 py-8 my-auto">
        <div className="w-full max-w-2xl bg-[#0a0f1d]/85 backdrop-blur-xl border border-white/10 rounded-2xl p-6 sm:p-10 shadow-2xl shadow-black/80 text-center">
          
          {/* Título Principal com Logo ao lado esquerdo e Destaque Máximo para SimuBoi */}
          <div className="relative mb-3 flex items-center justify-center gap-3 sm:gap-4 md:gap-5">
            {/* Halo de luz esmeralda suave ao redor do conjunto */}
            <div className="absolute -inset-4 bg-emerald-500/20 blur-3xl rounded-full pointer-events-none" />

            {/* Logo SimuBoi */}
            <div className="relative z-10 p-2.5 sm:p-3.5 md:p-4 rounded-2xl sm:rounded-3xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-emerald-400 shadow-xl shadow-emerald-500/40 border border-emerald-300/40 shrink-0 transform hover:scale-105 transition-transform duration-300">
              <TrendingUp className="text-white w-7 h-7 sm:w-9 sm:h-9 md:w-11 md:h-11 drop-shadow-md stroke-[2.5]" />
            </div>

            {/* Nome SimuBoi */}
            <h1 className="relative z-10 text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-display font-black tracking-tight text-white leading-none drop-shadow-[0_12px_35px_rgba(0,0,0,0.9)]">
              Simu<span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-200 drop-shadow-[0_0_35px_rgba(52,211,153,0.45)]">Boi</span>
            </h1>
          </div>

          <p className="text-base sm:text-lg text-slate-200 mt-2 font-medium max-w-lg mx-auto leading-relaxed tracking-wide">
            Inteligência em confinamento de bovinos de corte
          </p>

          {/* Informações Principais do SimuBoi (Grid de Recursos) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left mt-6 mb-8">
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 hover:border-emerald-500/30 transition-all">
              <div className="flex items-center gap-2 mb-1.5">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <h3 className="text-xs font-bold text-white font-display">Modelagem Bioeconômica</h3>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed font-light">
                Curvas de ganho em peso (GMD), conversão alimentar, custo por arroba produzida, margem bruta e fluxo de caixa.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 hover:border-teal-500/30 transition-all">
              <div className="flex items-center gap-2 mb-1.5">
                <div className="p-1.5 rounded-lg bg-teal-500/10 text-teal-400">
                  <Cpu className="w-4 h-4" />
                </div>
                <h3 className="text-xs font-bold text-white font-display">Análise Estocástica de Risco</h3>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed font-light">
                Simulações de Monte Carlo via amostragem Latin Hypercube (LHS), sensibilidade de Morris/Sobol e dominância estocástica.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 hover:border-indigo-500/30 transition-all">
              <div className="flex items-center gap-2 mb-1.5">
                <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
                  <Scan className="w-4 h-4" />
                </div>
                <h3 className="text-xs font-bold text-white font-display">Ultrassonografia de Carcaça</h3>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed font-light">
                Predição de Área de Olho de Lombo (AOL), acabamento de gordura (EGS) e determinação do ponto ótimo econômico de abate.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 hover:border-emerald-500/30 transition-all">
              <div className="flex items-center gap-2 mb-1.5">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="text-xs font-bold text-white font-display">Balanço de Carbono & ESG</h3>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed font-light">
                Estimativas de emissão entérica de GEE (Metano - IPCC Tier 2), pegada de carbono por kg de carcaça e conformidade.
              </p>
            </div>
          </div>

          {/* Único Botão de Ação: ENTRAR NO SISTEMA */}
          <div className="max-w-md mx-auto">
            <button
              id="enter-system-button"
              type="button"
              onClick={handleEnterSystem}
              className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white font-display font-bold text-base tracking-wide shadow-xl shadow-emerald-500/30 hover:shadow-emerald-500/50 border border-emerald-400/30 transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-3 cursor-pointer"
            >
              <span>ENTRAR NO SISTEMA</span>
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </button>
            <p className="text-[11px] text-slate-400 mt-2.5 font-light">
              Acesso direto e irrestrito à ferramenta de simulação e dados do rebanho.
            </p>
          </div>
        </div>
      </main>

      {/* 4. RODAPÉ INSTITUCIONAL DISCRETO */}
      <footer className="relative z-20 w-full px-6 py-3 text-center text-[11px] text-slate-400 font-light">
        <p>Universidade Federal de Santa Maria • Departamento de Zootecnia</p>
      </footer>
    </div>
  );
};
