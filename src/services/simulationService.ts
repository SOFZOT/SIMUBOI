import { SimulationInputs, SimulationResults, LHSSimulationResults, FluxoCaixaItem, LHSIteration, MorrisResult, SobolResult, EvolucaoPonto } from '../types';

function calculateMonthlyIRR(fluxoCaixa: FluxoCaixaItem[]): number {
  if (fluxoCaixa.length <= 1) return 0;
  const hasPositive = fluxoCaixa.some(f => f.saldo > 0);
  const hasNegative = fluxoCaixa.some(f => f.saldo < 0);
  if (!hasPositive) return -100;
  if (!hasNegative) return 0;

  const npvAt = (rate: number) =>
    fluxoCaixa.reduce((acc, item) => acc + item.saldo / Math.pow(1 + rate, item.mes), 0);

  let low = -0.9999;
  let high = 5.0;
  let guard = 0;
  while (npvAt(high) > 0 && guard < 20) {
    high *= 2;
    guard++;
  }
  if (npvAt(low) * npvAt(high) > 0) {
    return 0;
  }
  for (let iter = 0; iter < 60; iter++) {
    const mid = (low + high) / 2;
    const npvMid = npvAt(mid);
    if (Math.abs(npvMid) < 1e-7) return mid * 100;
    if (npvMid > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return ((low + high) / 2) * 100;
}

export function calculateSimulation(inputs: SimulationInputs): SimulationResults {
  const {
    pesoVivoInicial,
    pesoVivoFinal: inputPesoVivoFinal,
    rendimentoCarcaca,
    rendimentoCarcacaInicial,
    quebraPesoTransportePerc,
    gmd: inputGmd,
    precoBoiMagro,
    precoBoiGordo,
    cmsVolumoso: inputCmsVolumoso,
    cmsConcentrado: inputCmsConcentrado,
    precoVolumoso,
    precoConcentrado,
    sobrasCochoPerc,
    tempoAlimentacao,
    custoSanidadePorBoi,
    salarioMinimo,
    assistenciaTecnicaMes,
    proLaboreMes,
    energiaEletricaMes,
    segurosMes,
    financiamentoMes,
    itrMes,
    reparosManutencaoMes,
    depreciacaoMes,
    capacidadeEstatica,
    itensDepreciacao,
    boisMaoDeObra,
    encargosTrabalhistas,
    outrosDespesasValor,
    taxaMortalidade,
    tmaAnual,
    arrendamentoTerraPerc,
    valorTerraHa,
    areaAnimalM2,
    bonificacaoPerc,
    fretePorAnimal,
    precoEsterco,
    quantidadeEsterco,
    funruralPerc,
    valorResidual: valorResidualManual,
    itensFinanciamento,
    dieselLitrosCabecaDia,
    precoDiesel,
    comissaoCompraPerc,
    comissaoVendaPerc,
    investimentoSocialAnual,
    horasTreinamentoFuncionarioAno,
    indiceBemEstarAnimal,
    usoEnergiaRenovavelPerc,
    usoAguaRecicladaPerc,
    certificacaoCompliance,
    rastreabilidadeTotal,
    pesagens,
    ultrassom,
    raca,
    frameSize
  } = inputs;

  let gmd = inputGmd;
  let cmsVolumoso = inputCmsVolumoso;
  let cmsConcentrado = inputCmsConcentrado;
  let pesoVivoFinal = inputPesoVivoFinal;

  let gmdPerdaEstressePerc = 0;
  let cmsPerdaEstressePerc = 0;
  let statusClinicoClima = 'Conforto Térmico';

  const ativarEstresseTermico = inputs.ativarEstresseTermico ?? false;
  const averageThi = inputs.averageThi ?? 72;

  if (ativarEstresseTermico) {
    const racaLower = (raca || 'nelore').toLowerCase();
    const thi = averageThi;

    if (racaLower === 'nelore') {
      if (thi <= 75) {
        statusClinicoClima = 'Conforto Térmico';
        gmdPerdaEstressePerc = 0;
        cmsPerdaEstressePerc = 0;
      } else if (thi <= 79) {
        statusClinicoClima = 'Estresse Térmico Leve';
        gmdPerdaEstressePerc = (thi - 75) * 1.5;
        cmsPerdaEstressePerc = (thi - 75) * 1.0;
      } else if (thi <= 84) {
        statusClinicoClima = 'Estresse Térmico Severo';
        gmdPerdaEstressePerc = 6.0 + (thi - 79) * 3.5;
        cmsPerdaEstressePerc = 4.0 + (thi - 79) * 2.2;
      } else {
        statusClinicoClima = 'Emergência (Risco de Morte)';
        gmdPerdaEstressePerc = 23.5 + (thi - 84) * 6.0;
        cmsPerdaEstressePerc = 15.0 + (thi - 84) * 4.0;
      }
    } else if (racaLower === 'cruzamento') {
      if (thi <= 72) {
        statusClinicoClima = 'Conforto Térmico';
        gmdPerdaEstressePerc = 0;
        cmsPerdaEstressePerc = 0;
      } else if (thi <= 78) {
        statusClinicoClima = 'Estresse Térmico Leve';
        gmdPerdaEstressePerc = (thi - 72) * 2.0;
        cmsPerdaEstressePerc = (thi - 72) * 1.2;
      } else if (thi <= 84) {
        statusClinicoClima = 'Estresse Térmico Severo';
        gmdPerdaEstressePerc = 12.0 + (thi - 78) * 4.5;
        cmsPerdaEstressePerc = 7.2 + (thi - 78) * 2.8;
      } else {
        statusClinicoClima = 'Emergência (Risco de Morte)';
        gmdPerdaEstressePerc = 39.0 + (thi - 84) * 7.5;
        cmsPerdaEstressePerc = 24.0 + (thi - 84) * 5.0;
      }
    } else {
      if (thi <= 70) {
        statusClinicoClima = 'Conforto Térmico';
        gmdPerdaEstressePerc = 0;
        cmsPerdaEstressePerc = 0;
      } else if (thi <= 78) {
        statusClinicoClima = 'Estresse Térmico Leve';
        gmdPerdaEstressePerc = (thi - 70) * 2.8;
        cmsPerdaEstressePerc = (thi - 70) * 1.8;
      } else if (thi <= 84) {
        statusClinicoClima = 'Estresse Térmico Severo';
        gmdPerdaEstressePerc = 22.4 + (thi - 78) * 5.5;
        cmsPerdaEstressePerc = 14.4 + (thi - 78) * 3.8;
      } else {
        statusClinicoClima = 'Emergência (Risco de Morte)';
        gmdPerdaEstressePerc = 55.4 + (thi - 84) * 9.0;
        cmsPerdaEstressePerc = 37.2 + (thi - 84) * 6.0;
      }
    }

    gmdPerdaEstressePerc = Math.min(95, Math.max(0, gmdPerdaEstressePerc));
    cmsPerdaEstressePerc = Math.min(75, Math.max(0, cmsPerdaEstressePerc));

    gmd = inputGmd * (1 - gmdPerdaEstressePerc / 100);
    cmsVolumoso = inputCmsVolumoso * (1 - cmsPerdaEstressePerc / 100);
    cmsConcentrado = inputCmsConcentrado * (1 - cmsPerdaEstressePerc / 100);

    const ganhoOriginal = inputPesoVivoFinal - pesoVivoInicial;
    const ganhoAjustado = ganhoOriginal * (1 - gmdPerdaEstressePerc / 100);
    pesoVivoFinal = pesoVivoInicial + ganhoAjustado;
  }

  const tmaMensal = (Math.pow(1 + tmaAnual / 100, 1 / 12) - 1) * 100;

  // Calculate depreciation from items if available
  let totalDepreciacaoMes = Number(depreciacaoMes) || 0;
  let totalValorNovo = 0;
  if (itensDepreciacao && itensDepreciacao.length > 0) {
    totalValorNovo = itensDepreciacao.reduce((sum, item) => sum + (Number(item.valorNovo) || 0), 0);
    totalDepreciacaoMes = itensDepreciacao.reduce((acc, item) => {
      const valorNovo = Number(item.valorNovo) || 0;
      const valorResidualPerc = Number(item.valorResidualPerc) || 0;
      const vidaUtilAnos = Number(item.vidaUtilAnos) || 1;
      const valorDepreciavel = valorNovo * (1 - (valorResidualPerc / 100));
      const depreciacaoAnual = valorDepreciavel / Math.max(1, vidaUtilAnos);
      return acc + (depreciacaoAnual / 12);
    }, 0);
  }

  // Calculate financing from items if available
  let totalFinanciamentoMes = financiamentoMes;
  if (itensFinanciamento && itensFinanciamento.length > 0) {
    totalFinanciamentoMes = itensFinanciamento.reduce((acc, item) => {
      if (item.valorParcela && item.valorParcela > 0) {
        return acc + item.valorParcela;
      }
      // Se não tiver parcela, calcula usando Price (PMT)
      const r = (item.taxaJurosAnual / 100) / 12;
      const n = item.prazoMeses;
      if (r > 0 && n > 0) {
        const pmt = (item.valorPrincipal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        return acc + pmt;
      } else if (n > 0) {
        // Juros zero
        return acc + (item.valorPrincipal / n);
      }
      return acc;
    }, 0);
  }
  
  // Rateio por animal (Custo por animal por mês)
  const cap = Math.max(1, capacidadeEstatica);
  const depreciacaoPerAnimalMes = totalDepreciacaoMes / cap;
  const assistenciaPerAnimalMes = assistenciaTecnicaMes / cap;
  const proLaborePerAnimalMes = proLaboreMes / cap;
  const energiaPerAnimalMes = energiaEletricaMes / cap;
  const segurosPerAnimalMes = segurosMes / cap;
  const financiamentoPerAnimalMes = totalFinanciamentoMes / cap;
  const itrPerAnimalMes = itrMes / cap;
  const reparosPerAnimalMes = reparosManutencaoMes / cap;
  const valorNovoPerAnimal = totalValorNovo / cap;

  const survivalRate = Math.max(0.01, 1 - (Math.min(99, Math.max(0, taxaMortalidade)) / 100));
  const safeTempoAlimentacao = Math.max(1, tempoAlimentacao);
  const numMeses = safeTempoAlimentacao / 30.4167; // Média de dias no mês para maior precisão

  // 1. Custos Variáveis (Base por animal iniciado)
  const custoCompraBase = precoBoiMagro;
  const custoSanidadeBase = custoSanidadePorBoi;
  
  const fatorSobras = 1 + (sobrasCochoPerc / 100);
  const custoAlimentacaoVolumosoBase = cmsVolumoso * precoVolumoso * safeTempoAlimentacao * fatorSobras;
  const custoAlimentacaoConcentradoBase = cmsConcentrado * precoConcentrado * safeTempoAlimentacao * fatorSobras;
  const custoAlimentacaoTotalBase = custoAlimentacaoVolumosoBase + custoAlimentacaoConcentradoBase;
  
  // Mão de obra (Diarista/Contratada)
  const custoMaoDeObraBaseRaw = boisMaoDeObra > 0 ? (salarioMinimo * (1 + encargosTrabalhistas / 100)) / boisMaoDeObra : 0;
  const custoMaoDeObraTotalBase = custoMaoDeObraBaseRaw * (safeTempoAlimentacao / 30.4167);
  
  const custoDieselBase = dieselLitrosCabecaDia * precoDiesel * safeTempoAlimentacao;
  const custoFreteBase = fretePorAnimal;
  
  // Somatório dos custos variáveis para cálculo da oportunidade
  const somaVariaveisBase = custoCompraBase + custoSanidadeBase + custoAlimentacaoTotalBase + custoMaoDeObraTotalBase + custoFreteBase + custoDieselBase;
  const custoOportunidadeCapitalBase = somaVariaveisBase * (tmaMensal / 100) * (safeTempoAlimentacao / 30.4167);

  const custoVariavelTotalBase = somaVariaveisBase + custoOportunidadeCapitalBase + outrosDespesasValor;

  // 2. Custos Fixos (Base por animal iniciado)
  const custoAssistenciaTecnicaBase = assistenciaPerAnimalMes * numMeses;
  const custoProLaboreBase = proLaborePerAnimalMes * numMeses;
  const custoEnergiaBase = energiaPerAnimalMes * numMeses;
  const custoSegurosBase = segurosPerAnimalMes * numMeses;
  const custoFinanciamentoBase = financiamentoPerAnimalMes * numMeses;
  const custoITRBase = itrPerAnimalMes * numMeses;
  const custoReparosBase = reparosPerAnimalMes * numMeses;
  const custoDepreciacaoBase = depreciacaoPerAnimalMes * numMeses;
  
  // Oportunidade de máquinas: Valor Novo * TMA mensal * numMeses
  const custoOportunidadeMaquinasBase = valorNovoPerAnimal * (tmaMensal / 100) * numMeses;
  
  const areaAnimalHa = areaAnimalM2 / 10000;
  // Oportunidade da terra: Valor da terra (ha) * Arrendamento (%) * numMeses
  // Arrendamento é anual, então dividimos por 12 para mensal
  const custoOportunidadeTerraBase = (valorTerraHa * (arrendamentoTerraPerc / 100) / 12) * areaAnimalHa * numMeses;

  const custoFixoTotalBase = custoAssistenciaTecnicaBase + custoProLaboreBase + custoEnergiaBase + custoSegurosBase + custoFinanciamentoBase + custoITRBase + custoReparosBase + custoDepreciacaoBase + custoOportunidadeMaquinasBase + custoOportunidadeTerraBase;

  // --- AJUSTE DE MORTALIDADE (Distribuir custos sobre os sobreviventes) ---
  const custoCompra = custoCompraBase / survivalRate;
  const custoAlimentacaoTotal = custoAlimentacaoTotalBase / survivalRate;

  // Cálculo do Sobrecusto da Dieta (Refinado)
  // 1. Sobrecusto por Sobras (Diferença entre sobras atuais e o mínimo técnico de 1%)
  const fatorSobrasTecnico = 1.01;
  const custoAlimentacaoTecnicoBase = (cmsVolumoso * precoVolumoso + cmsConcentrado * precoConcentrado) * safeTempoAlimentacao * fatorSobrasTecnico;
  const custoAlimentacaoTecnico = custoAlimentacaoTecnicoBase / survivalRate;
  const sobrecustoSobras = Math.max(0, custoAlimentacaoTotal - custoAlimentacaoTecnico);

  // 2. Sobrecusto por Preço (Diferença entre preço atual e um benchmark de mercado -5%)
  const precoVolumosoOtimizado = precoVolumoso * 0.95;
  const precoConcentradoOtimizado = precoConcentrado * 0.95;
  const custoAlimentacaoPrecoOtimizadoBase = (cmsVolumoso * precoVolumosoOtimizado + cmsConcentrado * precoConcentradoOtimizado) * safeTempoAlimentacao * fatorSobras;
  const custoAlimentacaoPrecoOtimizado = custoAlimentacaoPrecoOtimizadoBase / survivalRate;
  const sobrecustoPreco = Math.max(0, custoAlimentacaoTotal - custoAlimentacaoPrecoOtimizado);

  // 3. Sobrecusto Total (Considerando ambos os fatores otimizados)
  const custoAlimentacaoOtimizadoBase = (cmsVolumoso * precoVolumosoOtimizado + cmsConcentrado * precoConcentradoOtimizado) * safeTempoAlimentacao * fatorSobrasTecnico;
  const custoAlimentacaoOtimizado = custoAlimentacaoOtimizadoBase / survivalRate;
  const sobrecustoDieta = Math.max(0, custoAlimentacaoTotal - custoAlimentacaoOtimizado);

  const custoSanidade = custoSanidadeBase / survivalRate;
  const custoMaoDeObraTotal = custoMaoDeObraTotalBase / survivalRate;
  const custoDiesel = custoDieselBase / survivalRate;
  const custoFrete = custoFreteBase / survivalRate;
  const custoOportunidadeCapital = custoOportunidadeCapitalBase / survivalRate;
  const custoOutros = outrosDespesasValor / survivalRate;
  
  const custoVariavelTotal = custoVariavelTotalBase / survivalRate;
  
  const custoAssistenciaTecnica = custoAssistenciaTecnicaBase / survivalRate;
  const custoProLabore = custoProLaboreBase / survivalRate;
  const custoEnergia = custoEnergiaBase / survivalRate;
  const custoSeguros = custoSegurosBase / survivalRate;
  const custoFinanciamento = custoFinanciamentoBase / survivalRate;
  const custoITR = custoITRBase / survivalRate;
  const custoReparos = custoReparosBase / survivalRate;
  const custoDepreciacao = custoDepreciacaoBase / survivalRate;
  const custoOportunidadeMaquinas = custoOportunidadeMaquinasBase / survivalRate;
  const custoOportunidadeTerra = custoOportunidadeTerraBase / survivalRate;

  const custoFixoTotal = custoFixoTotalBase / survivalRate;
  // -----------------------------------------------------------------------

  // 4. Receitas (Por animal sobrevivente)
  const pesoVivoFinalReal = pesoVivoFinal * (1 - quebraPesoTransportePerc / 100);
  const receitaVenda = (pesoVivoFinalReal * (rendimentoCarcaca / 100) / 15) * precoBoiGordo;
  const custoFunrural = receitaVenda * (funruralPerc / 100);
  
  const custoComissaoCompra = (custoCompraBase * comissaoCompraPerc / 100) / survivalRate;
  const custoComissaoVenda = (receitaVenda * comissaoVendaPerc / 100);
  const custoComissoes = custoComissaoCompra + custoComissaoVenda;

  const receitaBonificacao = receitaVenda * (bonificacaoPerc / 100);
  const receitaEsterco = precoEsterco * quantidadeEsterco;
  
  // Valor Residual manual por animal (o percentual residual dos ativos já reduz a base depreciável em 1 - residual%)
  const valorResidual = Math.max(0, valorResidualManual || 0);

  const ganhoPesoTotal = pesoVivoFinal - pesoVivoInicial;
  const ganhoPesoPositivo = Math.max(0, ganhoPesoTotal);

  // --- ESG CALCULATIONS ---
  // 1. Balanço de Nutrientes (base Matéria Seca - MS: 30% MS volumoso, 88% MS concentrado)
  const msVolumoso = cmsVolumoso * 0.30;
  const msConcentrado = cmsConcentrado * 0.88;
  const msTotalDia = msVolumoso + msConcentrado;

  const pbDietaMedia = msTotalDia > 0 ? (msVolumoso * 0.08 + msConcentrado * 0.18) / msTotalDia : 0;
  const pDietaMedia = msTotalDia > 0 ? (msVolumoso * 0.002 + msConcentrado * 0.005) / msTotalDia : 0;

  const ingestaoMS = msTotalDia * safeTempoAlimentacao;
  const ingestaoN = (ingestaoMS * pbDietaMedia) / 6.25;
  const retencaoN = (ganhoPesoPositivo * 0.15) / 6.25; // 15% de proteína no ganho
  const balancoNitrogenio = Math.max(0, ingestaoN - retencaoN);

  const ingestaoP = ingestaoMS * pDietaMedia;
  const retencaoP = ganhoPesoPositivo * 0.007; // 0.7% de fósforo no ganho
  const balancoFosforo = Math.max(0, ingestaoP - retencaoP);

  // 2. Emissões e Pegadas (IPCC Tier 1 + GWP28 AR5)
  const CH4_FACTOR_VOLUMOSO = 22; // g CH4 / kg MS de volumoso
  const CH4_FACTOR_CONCENTRADO = 12; // g CH4 / kg MS de concentrado
  const producaoMetanoPorDia = msVolumoso * CH4_FACTOR_VOLUMOSO + msConcentrado * CH4_FACTOR_CONCENTRADO; // g CH4/dia
  const emissaoMetanoKg = (producaoMetanoPorDia * safeTempoAlimentacao) / 1000; // total kg CH4 no ciclo por animal

  const pegadaCarbonoTotal = emissaoMetanoKg * 28; // kg CO2e por animal (GWP 28 do CH4) -> lote em t = (pegadaCarbonoTotal * cap) / 1000

  // Simulador de Crédito de Carbono (linha de base extensiva proporcional ao ganho: 65 kg CH4 para 150 kg de ganho)
  const linhaBaseMetano = ganhoPesoPositivo * (65 / 150);
  const co2eEvitadoKg = Math.max(0, (linhaBaseMetano - emissaoMetanoKg) * 28);
  const creditosGerados = co2eEvitadoKg / 1000; // toneladas de CO2e evitadas por animal
  const precoCreditoCarbono = Math.max(0, inputs.precoCreditoCarbono ?? 50);
  const receitaCreditoCarbono = creditosGerados * precoCreditoCarbono; // por animal

  const aguaRecicladaClamped = Math.max(0, Math.min(100, usoAguaRecicladaPerc || 0));
  const pegadaHidricaTotal = ((safeTempoAlimentacao * 45) / 1000) * (1 - aguaRecicladaClamped / 100); // m3/animal

  // 3. Eficiência de Uso da Terra
  const eficienciaUsoTerra = ganhoPesoPositivo > 0 ? areaAnimalM2 / ganhoPesoPositivo : 0; // m2/kg produzido

  // 4. Índice de Sustentabilidade Pecuária (0-100)
  const bemEstarClamped = Math.max(0, Math.min(10, indiceBemEstarAnimal || 0));
  const energiaRenovavelClamped = Math.max(0, Math.min(100, usoEnergiaRenovavelPerc || 0));
  const treinamentoClamped = Math.max(0, horasTreinamentoFuncionarioAno || 0);
  const investimentoSocialClamped = Math.max(0, investimentoSocialAnual || 0);

  let scoreESG = 0;
  scoreESG += (bemEstarClamped / 10) * 20; // Bem-estar (20%)
  scoreESG += (energiaRenovavelClamped / 100) * 15; // Energia (15%)
  scoreESG += (aguaRecicladaClamped / 100) * 10; // Água (10%)
  scoreESG += (certificacaoCompliance ? 15 : 0); // Governança (15%)
  scoreESG += (rastreabilidadeTotal ? 15 : 0); // Rastreabilidade (15%)
  scoreESG += Math.min(5, (treinamentoClamped / 40) * 5) + Math.min(5, (investimentoSocialClamped / 10000) * 5); // Social (10%: 5% treinamento + 5% investimento social)
  scoreESG += (ganhoPesoPositivo > 0 && emissaoMetanoKg < linhaBaseMetano ? 15 : 0); // Bônus por Redução de Emissão (15%)
  const indiceSustentabilidade = Math.max(0, Math.min(100, scoreESG));

  const receitaBruta = receitaVenda + receitaBonificacao + valorResidual + receitaEsterco + receitaCreditoCarbono;

  // 3. Totais (Ajustados com Reparos e Funrural)
  const custoOperacionalEfetivo = (custoVariavelTotal - custoOportunidadeCapital) + custoComissoes; 
  const custoOperacionalTotal = custoOperacionalEfetivo + custoDepreciacao + custoAssistenciaTecnica + custoProLabore + custoEnergia + custoSeguros + custoFinanciamento + custoITR + custoReparos + custoFunrural;
  
  const custoOportunidadeTotal = custoOportunidadeCapital + custoOportunidadeMaquinas + custoOportunidadeTerra;
  const custoTotal = custoOperacionalTotal + custoOportunidadeTotal;
  const custoVariavelTotalFinal = custoVariavelTotal + custoComissoes;
  const custoFixoTotalFinal = custoFixoTotal + custoFunrural;

  // 5. Indicadores
  const margemBruta = receitaBruta - custoOperacionalEfetivo;
  const margemLiquida = receitaBruta - custoOperacionalTotal;
  const lucro = receitaBruta - custoTotal;
  const lucroPorBoi = lucro;
  const giroAnual = 365 / Math.max(1, tempoAlimentacao);
  
  const arrobasProduzidas = (pesoVivoFinalReal * (rendimentoCarcaca / 100)) / 15;
  const arrobasIniciais = (pesoVivoInicial * (rendimentoCarcacaInicial / 100)) / 15; // Assuming same yield for initial weight for comparison
  const arrobasGanhos = arrobasProduzidas - arrobasIniciais;
  
  const custoKgGanho = ganhoPesoTotal > 0 ? (custoTotal - custoCompra) / ganhoPesoTotal : 0;
  const custoArrobaGanho = arrobasGanhos > 0 ? (custoTotal - custoCompra) / arrobasGanhos : 0;
  const eficienciaAlimentar = gmd > 0 ? (cmsVolumoso + cmsConcentrado) / gmd : 0;
  const custoPorArroba = arrobasProduzidas > 0 ? custoTotal / arrobasProduzidas : 0;
  const custoTotalPorAnimalDia = tempoAlimentacao > 0 ? custoTotal / tempoAlimentacao : 0;
  const custoTotalSemCompraDia = tempoAlimentacao > 0 ? (custoTotal - custoCompra) / tempoAlimentacao : 0;

  // 6. Evolução de Peso e Gordura (Diário para o gráfico)
  const evolucao: EvolucaoPonto[] = [];
  const egsInicial = 1.5; // mm (estimativa inicial comum)
  
  // Heurística de deposição de gordura (mm/dia) baseada em peso, raça e frame size
  const getGmdEgs = (peso: number, raca: string, frameSize: string) => {
    let base = 0.02; // mm/dia base
    
    // Ajuste por raça
    if (raca === 'cruzamento') base *= 1.15;
    if (raca === 'holandes') base *= 0.8;
    
    // Ajuste por frame size (animais menores terminam mais cedo)
    if (frameSize === 'pequeno') base *= 1.25;
    if (frameSize === 'grande') base *= 0.85;

    const aceleracao = peso > 400 ? (peso - 400) * 0.0002 : 0;
    return base + aceleracao;
  };

  let pesoAtualEvol = pesoVivoInicial;
  let egsAtualEvol = egsInicial;
  let custoAcumuladoEvol = custoCompra;
  
  const custoVariavelDia = (custoAlimentacaoTotal + custoSanidade + custoMaoDeObraTotal + custoDiesel + custoFrete + custoOutros) / safeTempoAlimentacao;
  const custoFixoDia = (custoFixoTotalFinal - custoFunrural) / safeTempoAlimentacao;

  const maxDiaEvol = Math.max(0, Math.round(tempoAlimentacao));
  const diasEvol: number[] = [0];
  for (let d = 5; d < maxDiaEvol; d += 5) {
    diasEvol.push(d);
  }
  if (maxDiaEvol > 0) {
    diasEvol.push(maxDiaEvol);
  }

  let prevDiaEvol = 0;
  for (const dia of diasEvol) {
    if (dia > 0) {
      const dt = dia - prevDiaEvol;
      const gmdEgs = getGmdEgs(pesoAtualEvol, raca, frameSize);
      
      // Redução do GMD conforme o animal engorda (eficiência cai)
      let gmdAjustado = gmd;
      if (egsAtualEvol > 6) {
        gmdAjustado *= 0.95;
      }
      if (egsAtualEvol > 10) {
        gmdAjustado *= 0.85;
      }

      pesoAtualEvol += gmdAjustado * dt;
      egsAtualEvol += gmdEgs * dt;
      custoAcumuladoEvol += (custoVariavelDia + custoFixoDia) * dt;
      prevDiaEvol = dia;
    }

    const pesagemReal = pesagens?.find(p => Math.abs(p.dia - dia) < 2.5);
    const ultrassomReal = ultrassom?.find(u => Math.abs(u.dia - dia) < 2.5);

    const deltaEGS = egsAtualEvol - egsInicial;
    const deltaPeso = pesoAtualEvol - pesoVivoInicial;
    
    const custoPorMmEGS = deltaEGS > 0 ? (custoAcumuladoEvol - custoCompra) / deltaEGS : 0;
    const custoPorKgGanhoEvol = deltaPeso > 0 ? (custoAcumuladoEvol - custoCompra) / deltaPeso : 0;

    // Calcular Lucro Estimado por animal no dia (Lucro Projetado)
    const progressoDia = maxDiaEvol > 0 ? dia / maxDiaEvol : 1;
    const rendimentoAtual = rendimentoCarcacaInicial + (rendimentoCarcaca - rendimentoCarcacaInicial) * progressoDia;
    const pesoVivoFinalRealAtual = pesoAtualEvol * (1 - quebraPesoTransportePerc / 100);
    const carcacaAtualKg = pesoVivoFinalRealAtual * (rendimentoAtual / 100);
    const arrobasAtuais = carcacaAtualKg / 15;
    const receitaVendaAtual = arrobasAtuais * precoBoiGordo;
    const custoFunruralAtual = receitaVendaAtual * (funruralPerc / 100);
    const custoComissaoVendaAtual = receitaVendaAtual * (comissaoVendaPerc / 100);
    const custoComissoesAtual = custoComissaoCompra + custoComissaoVendaAtual;
    const receitaBonificacaoAtual = receitaVendaAtual * (bonificacaoPerc / 100);
    const receitaEstercoAtual = (precoEsterco * quantidadeEsterco) * progressoDia;
    const valorResidualAtual = valorResidual * progressoDia;
    const receitaCreditoCarbonoAtual = receitaCreditoCarbono * progressoDia;
    const receitaBrutaAtual = receitaVendaAtual + receitaBonificacaoAtual + receitaEstercoAtual + valorResidualAtual + receitaCreditoCarbonoAtual;
    const custoOportunidadeCapitalAtual = custoOportunidadeCapital * progressoDia;
    const custoTotalDia = custoAcumuladoEvol + custoComissoesAtual + custoFunruralAtual + custoOportunidadeCapitalAtual;
    const lucroEstimado = receitaBrutaAtual - custoTotalDia;

    evolucao.push({
      dia,
      pesoEstimado: pesoAtualEvol,
      pesoReal: pesagemReal?.pesoReal,
      gorduraEstimada: egsAtualEvol,
      gorduraReal: ultrassomReal?.espessuraGorduraReal,
      custoAcumulado: custoAcumuladoEvol,
      custoPorMmEGS,
      custoPorKgGanho: custoPorKgGanhoEvol,
      lucroEstimado
    });
  }

  // Ponto de Equilíbrio (fechado exato considerando variação de Funrural e Comissão de Venda com o preço)
  const netArrobaFactor = 1 + (bonificacaoPerc - funruralPerc - comissaoVendaPerc) / 100;
  const custoTotalSemTaxasVenda = custoTotal - custoFunrural - custoComissaoVenda;
  const pontoEquilibrioPreco = arrobasProduzidas > 0 && netArrobaFactor > 0
    ? Math.max(0, (custoTotalSemTaxasVenda - valorResidual - receitaEsterco - receitaCreditoCarbono) / (arrobasProduzidas * netArrobaFactor))
    : 0;

  // 6. Fluxo de Caixa Detalhado (Mensal) - Fluxo Financeiro (Desembolsos Reais)
  const numMesesInteiro = Math.max(1, Math.ceil(tempoAlimentacao / 30));
  const fluxoCaixa: FluxoCaixaItem[] = [];
  let saldoAcumulado = 0;

  // Mês 0: Investimento Inicial (Compra)
  const saidaInicial = custoCompra;
  saldoAcumulado -= saidaInicial;
  fluxoCaixa.push({
    mes: 0,
    descricao: 'Compra de Animais',
    entradas: 0,
    saidas: saidaInicial,
    saldo: -saidaInicial,
    acumulado: saldoAcumulado,
    compraAnimais: saidaInicial,
    alimentacao: 0,
    sanidade: 0,
    operacional: 0,
    funrural: 0,
    vendaAnimais: 0,
    outrasReceitas: 0
  });

  // Custos mensais operacionais (Desembolsos Reais)
  // Excluímos Depreciação e Oportunidades (não são saídas de caixa)
  // Excluímos Funrural (será cobrado na venda, no último mês)
  const alimentacaoMensal = custoAlimentacaoTotal / numMesesInteiro;
  const sanidadeMensal = custoSanidade / numMesesInteiro;
  const operacionalMensal = (custoOperacionalTotal - custoCompra - custoDepreciacao - custoFunrural - custoAlimentacaoTotal - custoSanidade) / numMesesInteiro;

  for (let m = 1; m <= numMesesInteiro; m++) {
    let entradas = 0;
    let saidas = alimentacaoMensal + sanidadeMensal + operacionalMensal;
    let descricao = `Custos Operacionais - Mês ${m}`;
    
    let vendaAnimais = 0;
    let outrasReceitas = 0;
    let funrural = 0;

    if (m === numMesesInteiro) {
      vendaAnimais = receitaVenda + receitaBonificacao;
      outrasReceitas = receitaEsterco + valorResidual + receitaCreditoCarbono;
      entradas = receitaBruta;
      funrural = custoFunrural;
      saidas += funrural; // Funrural é cobrado no momento da venda
      descricao = `Venda de Animais + Outras Receitas (Líquido de Funrural)`;
    }

    const saldoMes = entradas - saidas;
    saldoAcumulado += saldoMes;

    fluxoCaixa.push({
      mes: m,
      descricao: m === numMesesInteiro ? 'Venda e Encerramento' : descricao,
      entradas: entradas,
      saidas: saidas,
      saldo: saldoMes,
      acumulado: saldoAcumulado,
      compraAnimais: 0,
      alimentacao: alimentacaoMensal,
      sanidade: sanidadeMensal,
      operacional: operacionalMensal,
      funrural: funrural,
      vendaAnimais: vendaAnimais,
      outrasReceitas: outrasReceitas
    });
  }

  // 7. Indicadores Financeiros Sincronizados com Fluxo de Caixa
  const vpl = fluxoCaixa.reduce((acc, item) => {
    return acc + item.saldo / Math.pow(1 + tmaMensal / 100, item.mes);
  }, 0);

  const animaisPorHa = inputs.animaisHa; 
  const lucroPorHa = lucro * survivalRate * animaisPorHa;
  const vplPorHa = vpl * survivalRate * animaisPorHa;
  const custoTotalPorHa = custoTotal * survivalRate * animaisPorHa;
  const receitaBrutaPorHa = receitaBruta * survivalRate * animaisPorHa;

  const vpPositivo = fluxoCaixa.reduce((acc, item) => {
    return acc + (item.entradas / Math.pow(1 + tmaMensal / 100, item.mes));
  }, 0);
  const vpNegativo = fluxoCaixa.reduce((acc, item) => {
    return acc + (item.saidas / Math.pow(1 + tmaMensal / 100, item.mes));
  }, 0);
  const indiceBeneficioCusto = vpNegativo !== 0 ? vpPositivo / vpNegativo : 0;

  const roia = (Math.pow(Math.max(0.0001, indiceBeneficioCusto), 1 / Math.max(1, numMesesInteiro)) - 1) * 100;

  const tir = calculateMonthlyIRR(fluxoCaixa);
  
  // Payback Simples baseado na recuperação real do fluxo de caixa (-1 quando não recupera)
  let payback = -1;
  if (fluxoCaixa.length > 0 && fluxoCaixa[0].acumulado >= 0) {
    payback = 0;
  } else {
    for (let i = 1; i < fluxoCaixa.length; i++) {
      const prevAcum = fluxoCaixa[i - 1].acumulado;
      const currAcum = fluxoCaixa[i].acumulado;
      if (prevAcum < 0 && currAcum >= 0 && fluxoCaixa[i].saldo > 0) {
        payback = (fluxoCaixa[i].mes - 1) + (Math.abs(prevAcum) / fluxoCaixa[i].saldo);
        break;
      }
    }
  }

  // Payback Descontado (-1 quando o VPL acumulado não atinge zero)
  let paybackDescontado = -1;
  let vplAcumuladoParaPayback = fluxoCaixa[0]?.saldo ?? 0;
  if (fluxoCaixa.length > 0 && vplAcumuladoParaPayback >= 0) {
    paybackDescontado = 0;
  } else {
    for (let i = 1; i < fluxoCaixa.length; i++) {
      const item = fluxoCaixa[i];
      const valorDescontado = item.saldo / Math.pow(1 + tmaMensal / 100, item.mes);
      const vplAnterior = vplAcumuladoParaPayback;
      vplAcumuladoParaPayback += valorDescontado;

      if (vplAnterior < 0 && vplAcumuladoParaPayback >= 0 && valorDescontado > 0) {
        paybackDescontado = (item.mes - 1) + (Math.abs(vplAnterior) / valorDescontado);
        break;
      }
    }
  }

  const precoArrobaMagro = pesoVivoInicial > 0 ? (precoBoiMagro * 30) / pesoVivoInicial : 0;
  const precoArrobaGordo = precoBoiGordo;
  const agioDesagio = precoArrobaGordo > 0 ? ((precoArrobaMagro / precoArrobaGordo) - 1) * 100 : 0;

  return {
    custoFixo: custoFixoTotalFinal,
    custoVariavel: custoVariavelTotalFinal,
    custoOperacionalEfetivo,
    custoOperacionalTotal,
    custoTotal,
    custoOportunidadeTotal,
    receitaBruta,
    receitaBrutaPorHa,
    receitaVenda,
    receitaBonificacao,
    receitaEsterco,
    valorResidual,
    receitaCreditoCarbono,
    margemBruta,
    margemLiquida,
    lucro,
    lucroPorBoi,
    lucroPorHa,
    giroAnual,
    pontoEquilibrioPreco,
    vpl,
    vplPorHa,
    tir,
    payback,
    paybackDescontado,
    indiceBeneficioCusto,
    roia,
    custoKgGanho,
    custoArrobaGanho,
    custoPorArroba,
    custoTotalPorAnimalDia,
    custoTotalSemCompraDia,
    custoAlimentacao: custoAlimentacaoTotal,
    sobrecustoDieta,
    sobrecustoSobras,
    sobrecustoPreco,
    custoCompraAnimal: custoCompra,
    custoMaoDeObra: custoMaoDeObraTotal,
    custoSanidade,
    custoFrete,
    custoAssistenciaTecnica,
    custoProLabore,
    custoEnergia,
    custoDiesel,
    custoComissoes,
    custoReparos,
    custoSeguros,
    custoFinanciamento,
    totalFinanciamentoMes,
    custoITR,
    custoDepreciacao,
    totalDepreciacaoMes,
    totalInvestimento: totalValorNovo,
    custoOportunidadeMaquinas,
    custoOportunidadeTerra,
    custoOportunidadeCapital,
    custoOutros,
    custoFunrural,
    agioDesagio,
    
    // ESG Results
    balancoNitrogenio,
    balancoFosforo,
    emissaoMetanoKg,
    eficienciaUsoTerra,
    pegadaCarbonoTotal,
    pegadaHidricaTotal,
    indiceSustentabilidade,

    ganhoPesoTotal,
    arrobasProduzidas: arrobasGanhos,
    eficienciaAlimentar,
    custoTotalPorHa,
    fluxoCaixa,
    evolucao,

    // Métricas de Impacto do Estresse Térmico
    gmdOriginal: inputGmd,
    cmsVolumosoOriginal: inputCmsVolumoso,
    cmsConcentradoOriginal: inputCmsConcentrado,
    gmdPerdaEstressePerc,
    cmsPerdaEstressePerc,
    thiCalculado: ativarEstresseTermico ? averageThi : undefined,
    statusClinicoClima
  };
}

// Mersenne Twister implementation for reproducible and high-quality random numbers
class MersenneTwister {
  private mt = new Array(624);
  private index = 0;

  constructor(seed = Date.now()) {
    this.mt[0] = seed >>> 0;
    for (let i = 1; i < 624; i++) {
      const s = this.mt[i - 1] ^ (this.mt[i - 1] >>> 30);
      this.mt[i] = (((((s & 0xffff0000) >>> 16) * 1812433253) << 16) + (s & 0x0000ffff) * 1812433253 + i) >>> 0;
    }
  }

  random() {
    if (this.index === 0) this.generateNumbers();

    let y = this.mt[this.index];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= y >>> 18;

    this.index = (this.index + 1) % 624;
    return (y >>> 0) / 4294967296;
  }

  private generateNumbers() {
    for (let i = 0; i < 624; i++) {
      const y = (this.mt[i] & 0x80000000) + (this.mt[(i + 1) % 624] & 0x7fffffff);
      this.mt[i] = this.mt[(i + 397) % 624] ^ (y >>> 1);
      if (y % 2 !== 0) this.mt[i] ^= 0x9908b0df;
    }
  }
}

// Helper for normal distribution random numbers (Box-Muller transform)
function randomNormal(mean: number, stdDev: number, rng: { random: () => number } = Math): number {
  const u = Math.max(1e-12, 1 - rng.random());
  const v = rng.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return z * stdDev + mean;
}

// Gamma distribution sampler (Marsaglia and Tsang)
function randomGamma(alpha: number, beta: number, rng: { random: () => number } = Math): number {
  const safeAlpha = Math.max(1e-4, alpha);
  if (safeAlpha < 1) {
    const u = Math.max(1e-12, rng.random());
    return randomGamma(safeAlpha + 1, beta, rng) * Math.pow(u, 1 / safeAlpha);
  }
  const d = safeAlpha - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  while (true) {
    let x: number, v: number;
    do {
      x = randomNormal(0, 1, rng);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = Math.max(1e-12, rng.random());
    if (u < 1 - 0.0331 * x * x * x * x) return d * v * beta;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v * beta;
  }
}

// Positive Stable distribution sampler (Chambers-Mallows-Stuck)
// Used for Gumbel copula with index alpha in (0, 1]
function randomPositiveStable(alpha: number, rng: { random: () => number } = Math): number {
  const a = Math.max(0.01, Math.min(0.9999, alpha));
  if (a >= 0.9999) return 1;
  // Keep u strictly inside (-pi/2, pi/2) so cos(u) > 0
  const u = (Math.max(1e-9, Math.min(1 - 1e-9, rng.random())) - 0.5) * Math.PI;
  const w = -Math.log(Math.max(1e-12, rng.random()));
  const b = 1 - a;

  const angle = Math.max(1e-9, Math.min(Math.PI - 1e-9, a * (u + Math.PI / 2)));
  const term1 = Math.sin(angle) / Math.pow(Math.max(1e-12, Math.cos(u)), 1 / a);
  const cosDiff = Math.max(1e-12, Math.cos(u - a * (u + Math.PI / 2)));
  const term2 = Math.pow(cosDiff / w, b / a);

  const res = term1 * term2;
  return Number.isFinite(res) && res > 0 ? res : 1;
}

// Inverse Normal CDF approximation for LHS
function inverseNormalCDF(p: number, mean: number, stdDev: number): number {
  const safeP = Math.max(0.0001, Math.min(0.9999, p));
  const t = safeP < 0.5 ? Math.sqrt(-2.0 * Math.log(safeP)) : Math.sqrt(-2.0 * Math.log(1.0 - safeP));
  const x = t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t);
  const z = safeP < 0.5 ? -x : x;
  return mean + z * stdDev;
}

// Inverse Log-logistic CDF: F^-1(p) = alpha * (p / (1-p))^(1/beta)
function inverseLogLogisticCDF(p: number, alpha: number, beta: number): number {
  const safeP = Math.max(0.0001, Math.min(0.9999, p));
  return alpha * Math.pow(safeP / (1 - safeP), 1 / Math.max(1.01, beta));
}

// Inverse Log-Normal CDF matched to exact mean and stdDev (strictly positive support)
function inverseLogNormalCDF(p: number, mean: number, stdDev: number): number {
  const safeMean = Math.max(1e-8, mean);
  const safeStd = Math.max(1e-8, stdDev);
  const sigma2 = Math.log(1 + (safeStd * safeStd) / (safeMean * safeMean));
  const sigma = Math.sqrt(sigma2);
  const mu = Math.log(safeMean) - 0.5 * sigma2;
  const z = inverseNormalCDF(p, 0, 1);
  return Math.exp(mu + sigma * z);
}

// Lanczos log-gamma approximation
function lnGamma(z: number): number {
  const coeffs = [
    76.18009172947146,
    -86.50532032941677,
    24.01409824083091,
    -1.231739572450155,
    0.001208650973866179,
    -0.000005395239384953
  ];
  let x = z;
  let y = z;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < coeffs.length; j++) {
    y += 1;
    ser += coeffs[j] / y;
  }
  return -tmp + Math.log(2.5066282746310005 * ser / x);
}

// Regularized lower incomplete gamma P(a, x)
function lowerIncompleteGammaP(a: number, x: number): number {
  if (x <= 0) return 0;
  if (a <= 0) return 1;
  const gln = lnGamma(a);
  if (x < a + 1) {
    let ap = a;
    let sum = 1 / a;
    let del = sum;
    for (let n = 1; n <= 120; n++) {
      ap += 1;
      del *= x / ap;
      sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-10) break;
    }
    return Math.max(0, Math.min(1, sum * Math.exp(-x + a * Math.log(x) - gln)));
  } else {
    // Continued fraction for Q(a, x), then P = 1 - Q
    let b = x + 1 - a;
    let c = 1 / 1e-30;
    let d = 1 / b;
    let h = d;
    for (let i = 1; i <= 120; i++) {
      const an = -i * (i - a);
      b += 2;
      d = an * d + b;
      if (Math.abs(d) < 1e-30) d = 1e-30;
      c = b + an / c;
      if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-10) break;
    }
    const q = Math.exp(-x + a * Math.log(x) - gln) * h;
    return Math.max(0, Math.min(1, 1 - q));
  }
}

// Exact Inverse Pearson Type V (Inverse Gamma) CDF
// X ~ InvGamma(alpha, beta) => F(x) = Q(alpha, beta / x) = 1 - P(alpha, beta / x)
// Solving F(x) = p <=> P(alpha, g) = 1 - p with g = beta / x
function inversePearson5CDF(p: number, alpha: number, beta: number): number {
  const safeP = Math.max(0.0001, Math.min(0.9999, p));
  const safeAlpha = Math.max(1.01, alpha);
  const safeBeta = Math.max(1e-8, beta);
  const targetP = 1 - safeP;

  // Initial bracket around Wilson-Hilferty guess (strictly positive)
  const z = inverseNormalCDF(targetP, 0, 1);
  const v = 1 / (9 * safeAlpha);
  const whInner = 1 - v + z * Math.sqrt(v);
  let guess = whInner > 0.05 ? safeAlpha * whInner * whInner * whInner : safeAlpha * Math.exp(z / Math.sqrt(safeAlpha));
  guess = Math.max(1e-6, guess);

  let lo = guess * 0.5;
  let hi = guess * 2.0;
  for (let i = 0; i < 20 && lowerIncompleteGammaP(safeAlpha, lo) > targetP; i++) lo *= 0.25;
  for (let i = 0; i < 20 && lowerIncompleteGammaP(safeAlpha, hi) < targetP; i++) hi *= 2.5;

  // Bracketed bisection for guaranteed monotonic convergence without negative tail spikes
  for (let iter = 0; iter < 32; iter++) {
    const mid = 0.5 * (lo + hi);
    const cdfMid = lowerIncompleteGammaP(safeAlpha, mid);
    if (cdfMid < targetP) lo = mid;
    else hi = mid;
    if ((hi - lo) <= 1e-8 * Math.max(1, mid)) break;
  }

  const g = Math.max(1e-6, 0.5 * (lo + hi));
  return safeBeta / g;
}

// Inverse Laplace CDF
function inverseLaplaceCDF(p: number, mu: number, b: number): number {
  const safeP = Math.max(0.0001, Math.min(0.9999, p));
  if (safeP < 0.5) {
    return mu + b * Math.log(2 * safeP);
  } else {
    return mu - b * Math.log(2 * (1 - safeP));
  }
}

// Approximations for parameter estimation from mean and stdDev
function estimateLaplaceParams(mean: number, stdDev: number) {
  const mu = mean;
  const b = stdDev / Math.sqrt(2);
  return { mu, b };
}

function estimateLogLogisticParams(mean: number, stdDev: number) {
  const safeMean = Math.max(0.0001, mean);
  const safeStd = Math.max(0.0001, stdDev);
  const cv = safeStd / safeMean;
  const beta = Math.max(1.05, Math.PI / (cv * Math.sqrt(3))); // Approximation for shape parameter (>1 for finite mean)
  const sinc = Math.sin(Math.PI / beta) / (Math.PI / beta);
  const alpha = safeMean * Math.max(0.05, sinc);
  return { alpha, beta };
}

function estimatePearson5Params(mean: number, stdDev: number) {
  const safeMean = Math.max(0.0001, mean);
  const variance = Math.max(1e-8, stdDev * stdDev);
  const alpha = (safeMean * safeMean / variance) + 2;
  const beta = safeMean * (alpha - 1);
  return { alpha, beta };
}

function shuffleArray(array: any[], rng: { random: () => number } = Math) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(rng.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

// Strict Cholesky decomposition returning null if matrix is not positive definite
function choleskyStrict(matrix: number[][]): number[][] | null {
  const n = matrix.length;
  const L = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) {
        sum += L[i][k] * L[j][k];
      }
      if (i === j) {
        const diag = matrix[i][i] - sum;
        if (diag <= 1e-8 || !Number.isFinite(diag)) return null;
        L[i][j] = Math.sqrt(diag);
      } else {
        L[i][j] = (matrix[i][j] - sum) / L[j][j];
      }
    }
  }
  return L;
}

// Jacobi eigenvalue clipping to strictly positive eigenvalues for Higham projection
function clipSymmetricEigenvalues(M: number[][], minEig: number = 1e-5): number[][] {
  const n = M.length;
  const V: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  const D: number[][] = M.map(r => [...r]);

  for (let iter = 0; iter < 60; iter++) {
    let maxOff = 0;
    let p = 0;
    let q = 1;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = Math.abs(D[i][j]);
        if (a > maxOff) {
          maxOff = a;
          p = i;
          q = j;
        }
      }
    }
    if (maxOff < 1e-10) break;
    const app = D[p][p];
    const aqq = D[q][q];
    const apq = D[p][q];
    const tau = (aqq - app) / (2 * apq);
    const t = tau >= 0
      ? 1 / (tau + Math.sqrt(1 + tau * tau))
      : -1 / (-tau + Math.sqrt(1 + tau * tau));
    const c = 1 / Math.sqrt(1 + t * t);
    const s = t * c;
    D[p][p] = app - t * apq;
    D[q][q] = aqq + t * apq;
    D[p][q] = 0;
    D[q][p] = 0;
    for (let k = 0; k < n; k++) {
      if (k !== p && k !== q) {
        const dkp = D[k][p];
        const dkq = D[k][q];
        D[k][p] = c * dkp - s * dkq;
        D[p][k] = D[k][p];
        D[k][q] = s * dkp + c * dkq;
        D[q][k] = D[k][q];
      }
      const vkp = V[k][p];
      const vkq = V[k][q];
      V[k][p] = c * vkp - s * vkq;
      V[k][q] = s * vkp + c * vkq;
    }
  }

  const res = Array.from({ length: n }, () => Array(n).fill(0));
  for (let k = 0; k < n; k++) {
    const lam = Math.max(minEig, D[k][k]);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        res[i][j] += lam * V[i][k] * V[j][k];
      }
    }
  }
  return res;
}

// Higham alternating projections onto nearest PSD correlation matrix (only on active correlated block)
function nearestCorrelationBlock(sub: number[][]): number[][] {
  const m = sub.length;
  let Y = sub.map(r => [...r]);
  let dS = Array.from({ length: m }, () => Array(m).fill(0));

  for (let it = 0; it < 15; it++) {
    const R = Y.map((r, i) => r.map((v, j) => v - dS[i][j]));
    const X = clipSymmetricEigenvalues(R, 1e-5);
    dS = X.map((r, i) => r.map((v, j) => v - R[i][j]));
    Y = X.map((r, i) => r.map((v, j) => (i === j ? 1 : v)));
  }

  const psd = clipSymmetricEigenvalues(Y, 1e-4);
  const invD = psd.map((r, i) => 1 / Math.sqrt(Math.max(1e-8, r[i])));
  return psd.map((r, i) =>
    r.map((v, j) => (i === j ? 1 : Math.max(-0.99, Math.min(0.99, v * invD[i] * invD[j]))))
  );
}

// Ensure a correlation matrix is symmetric and positive definite via Higham nearest correlation projection
function buildPSDCholesky(rawMatrix: number[][]): { L: number[][]; adjustedMatrix: number[][] } {
  const n = rawMatrix.length;
  const sym = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : Math.max(-0.99, Math.min(0.99, 0.5 * (rawMatrix[i][j] + rawMatrix[j][i])))))
  );

  const direct = choleskyStrict(sym);
  if (direct) return { L: direct, adjustedMatrix: sym };

  // Project only the active correlated submatrix so uncorrelated rows stay exactly 0
  const activeIdx: number[] = [];
  for (let i = 0; i < n; i++) {
    const hasCorr = sym[i].some((v, j) => i !== j && Math.abs(v) > 1e-9);
    if (hasCorr) activeIdx.push(i);
  }

  if (activeIdx.length >= 2) {
    const sub = activeIdx.map(i => activeIdx.map(j => sym[i][j]));
    const projectedSub = nearestCorrelationBlock(sub);
    const projectedFull = sym.map(r => [...r]);
    for (let a = 0; a < activeIdx.length; a++) {
      for (let b = 0; b < activeIdx.length; b++) {
        projectedFull[activeIdx[a]][activeIdx[b]] = projectedSub[a][b];
      }
    }
    const projChol = choleskyStrict(projectedFull);
    if (projChol) return { L: projChol, adjustedMatrix: projectedFull };
  }

  // Fallback minimal shrinkage if numerical conditioning still rejects Cholesky
  let lo = 0;
  let hi = 1;
  let bestL: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  let bestMat: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));

  for (let step = 0; step < 22; step++) {
    const mid = 0.5 * (lo + hi);
    const candidate = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 1 : sym[i][j] * (1 - mid)))
    );
    const chol = choleskyStrict(candidate);
    if (chol) {
      hi = mid;
      bestL = chol;
      bestMat = candidate;
    } else {
      lo = mid;
    }
  }
  return { L: bestL, adjustedMatrix: bestMat };
}

// Sample marginal quantile cleanly for a given key
function sampleMarginalValue(
  key: string,
  p: number,
  mean: number,
  stdDev: number,
  distParams?: Record<string, any>
): number {
  const safeP = Math.max(0.0001, Math.min(0.9999, p));
  if (key === 'precoBoiMagro' || key === 'precoConcentrado') {
    const { alpha, beta } = distParams?.[key] || estimateLogLogisticParams(mean, stdDev);
    return inverseLogLogisticCDF(safeP, alpha, beta);
  } else if (key === 'precoBoiGordo') {
    const { mu, b } = distParams?.[key] || estimateLaplaceParams(mean, stdDev);
    return inverseLaplaceCDF(safeP, mu, b);
  } else if (key === 'precoVolumoso') {
    const { alpha, beta } = distParams?.[key] || estimatePearson5Params(mean, stdDev);
    return inversePearson5CDF(safeP, alpha, beta);
  } else if (mean > 0 && stdDev / mean >= 0.22) {
    // Use Log-Normal for high-CV strictly positive inputs so tails never collapse to 0 or negative bounds
    return inverseLogNormalCDF(safeP, mean, stdDev);
  } else {
    return inverseNormalCDF(safeP, mean, stdDev);
  }
}

// Apply consistent physical bounds and synchronize feeding duration when weight/GMD change
function sanitizeSimulatedInputs(
  simInputs: SimulationInputs,
  baseInputs: SimulationInputs,
  variedKeys: string[]
): SimulationInputs {
  const out: SimulationInputs = { ...simInputs };

  out.pesoVivoInicial = Math.max(50, out.pesoVivoInicial);
  out.pesoVivoFinal = Math.max(out.pesoVivoInicial + 1, out.pesoVivoFinal);
  out.gmd = Math.max(0.05, out.gmd);
  out.cmsVolumoso = Math.max(0.0001, out.cmsVolumoso);
  out.cmsConcentrado = Math.max(0.0001, out.cmsConcentrado);
  out.precoBoiMagro = Math.max(1, out.precoBoiMagro);
  out.precoBoiGordo = Math.max(1, out.precoBoiGordo);
  out.precoVolumoso = Math.max(0.001, out.precoVolumoso);
  out.precoConcentrado = Math.max(0.001, out.precoConcentrado);
  out.rendimentoCarcaca = Math.max(10, Math.min(85, out.rendimentoCarcaca));
  out.taxaMortalidade = Math.max(0, Math.min(99, out.taxaMortalidade));
  out.sobrasCochoPerc = Math.max(0, Math.min(100, out.sobrasCochoPerc));
  out.arrendamentoTerraPerc = Math.max(0, Math.min(100, out.arrendamentoTerraPerc));
  out.funruralPerc = Math.max(0, Math.min(50, out.funruralPerc));
  out.bonificacaoPerc = Math.max(0, Math.min(100, out.bonificacaoPerc));
  out.tmaAnual = Math.max(0, out.tmaAnual);
  out.valorTerraHa = Math.max(0, out.valorTerraHa);
  out.areaAnimalM2 = Math.max(1, out.areaAnimalM2);
  out.animaisHa = Math.max(0.05, out.animaisHa);
  out.boisMaoDeObra = Math.max(1, out.boisMaoDeObra);
  out.salarioMinimo = Math.max(0, out.salarioMinimo);
  out.encargosTrabalhistas = Math.max(0, out.encargosTrabalhistas);
  out.custoSanidadePorBoi = Math.max(0, out.custoSanidadePorBoi);
  out.outrosDespesasValor = Math.max(0, out.outrosDespesasValor);
  out.fretePorAnimal = Math.max(0, out.fretePorAnimal);
  out.precoEsterco = Math.max(0, out.precoEsterco);
  out.quantidadeEsterco = Math.max(0, out.quantidadeEsterco);
  out.segurosMes = Math.max(0, out.segurosMes);
  out.financiamentoMes = Math.max(0, out.financiamentoMes);

  const variedPerf = variedKeys.some(k => k === 'pesoVivoInicial' || k === 'pesoVivoFinal' || k === 'gmd');
  const variedTempo = variedKeys.includes('tempoAlimentacao');
  if (variedPerf && !variedTempo) {
    out.tempoAlimentacao = Math.max(1, Math.ceil((out.pesoVivoFinal - out.pesoVivoInicial) / out.gmd));
  } else if (variedPerf && variedTempo && baseInputs.tempoAlimentacao > 0) {
    const tempoRatio = Math.max(0.2, out.tempoAlimentacao / baseInputs.tempoAlimentacao);
    const derived = Math.ceil((out.pesoVivoFinal - out.pesoVivoInicial) / out.gmd);
    out.tempoAlimentacao = Math.max(1, Math.round(derived * tempoRatio));
  } else {
    out.tempoAlimentacao = Math.max(1, Math.round(out.tempoAlimentacao));
  }

  return out;
}

// Iman-Conover style rank reordering: pairs exact LHS marginal sample values to match target copula ranks
function rankReorderColumn(lhsValues: number[], scoreColumn: number[]): number[] {
  const n = lhsValues.length;
  const sortedValues = [...lhsValues].sort((a, b) => a - b);
  const idxByScore = Array.from({ length: n }, (_, i) => i).sort((a, b) => scoreColumn[a] - scoreColumn[b]);
  const reordered = new Array<number>(n);
  for (let rank = 0; rank < n; rank++) {
    reordered[idxByScore[rank]] = sortedValues[rank];
  }
  return reordered;
}

const NOMES_AMIGAVEIS: Record<string, string> = {
  precoBoiMagro: 'Preço Boi Magro (R$/animal)',
  precoBoiGordo: 'Preço Boi Gordo (R$/@)',
  gmd: 'GMD',
  precoConcentrado: 'Preço Concentrado (MV)',
  precoVolumoso: 'Preço Volumoso (MV)',
  sobrasCochoPerc: 'Sobras no Cocho (%)',
  pesoVivoInicial: 'Peso Inicial',
  pesoVivoFinal: 'Peso Final',
  cmsVolumoso: 'CMV Volumoso',
  cmsConcentrado: 'CMV Concentrado',
  taxaMortalidade: 'Mortalidade',
  tempoAlimentacao: 'Tempo Alimentação',
  valorTerraHa: 'Valor da Terra',
  arrendamentoTerraPerc: 'Arrendamento',
  areaAnimalM2: 'Área por Animal (m²)',
  rendimentoCarcaca: 'Rendimento de Carcaça (%)',
  custoSanidadePorBoi: 'Sanidade',
  outrosDespesasValor: 'Outras Despesas (R$)',
  bonificacaoPerc: 'Bonificação Carcaça (%)',
  fretePorAnimal: 'Frete, Guia transporte, Comissão compra e venda, Rastreabilidade (R$/animal)',
  precoEsterco: 'Preço Esterco (R$/ton)',
  quantidadeEsterco: 'Quantidade Esterco (ton)',
  tmaAnual: 'TMA Anual (%)',
  funruralPerc: 'Funrural (%)',
  segurosMes: 'Seguros Patrimoniais',
  financiamentoMes: 'Financiamento/Dívida',
  salarioMinimo: 'Salário Base (R$)',
  boisMaoDeObra: 'Relação Bois/Funcionário',
  encargosTrabalhistas: 'Encargos Trabalhistas (%)',
  animaisHa: 'Lotação (cab/ha)'
};

export function runLHSSimulation(inputs: SimulationInputs, iterations: number = 100000): LHSSimulationResults {
  const safeIterations = Math.max(10, Math.floor(iterations));
  const rng = new MersenneTwister(42); // Fixed seed for reproducibility
  const results: number[] = [];
  let prejuizos = 0;

  // Identificar chaves com desvio padrão válido (> 0) e numérico finito nos inputs
  const keysToSimulate = Object.keys(inputs.desviosPadrao || {}).filter(k => {
    const sd = inputs.desviosPadrao[k];
    const baseVal = (inputs as any)[k];
    return typeof sd === 'number' && Number.isFinite(sd) && sd > 0 && typeof baseVal === 'number' && Number.isFinite(baseVal);
  });
  const nKeys = keysToSimulate.length;

  // Matriz de correlação baseada nos inputs (default: Pacheco et al. 2014)
  const rawCorrMatrix = Array.from({ length: nKeys }, () => Array(nKeys).fill(0));
  for (let i = 0; i < nKeys; i++) rawCorrMatrix[i][i] = 1;

  const correlations = inputs.correlacoes || {};
  const copulaType = inputs.copulaType || 'gaussian';

  for (let i = 0; i < nKeys; i++) {
    for (let j = i + 1; j < nKeys; j++) {
      const keyI = keysToSimulate[i];
      const keyJ = keysToSimulate[j];
      const cIJ = correlations[keyI]?.[keyJ];
      const cJI = correlations[keyJ]?.[keyI];
      const corr = typeof cIJ === 'number' && Number.isFinite(cIJ)
        ? cIJ
        : (typeof cJI === 'number' && Number.isFinite(cJI) ? cJI : 0);
      const clamped = Math.max(-0.99, Math.min(0.99, corr));
      rawCorrMatrix[i][j] = clamped;
      rawCorrMatrix[j][i] = clamped;
    }
  }

  // Para Cópula de Spearman, converter correlação de postos para correlação linear equivalente no espaço Gaussiano:
  // rho_pearson = 2 * sin(pi / 6 * rho_spearman)
  const effectiveMatrix = rawCorrMatrix.map((row, i) =>
    row.map((val, j) => {
      if (i === j) return 1;
      return copulaType === 'spearman'
        ? Math.max(-0.99, Math.min(0.99, 2 * Math.sin((Math.PI / 6) * val)))
        : val;
    })
  );

  const { L, adjustedMatrix: corrMatrix } = nKeys > 0
    ? buildPSDCholesky(effectiveMatrix)
    : { L: [] as number[][], adjustedMatrix: [] as number[][] };

  // Pre-calculate parameters for specific distributions
  const distParams: Record<string, any> = {};
  keysToSimulate.forEach(key => {
    const mean = (inputs as any)[key];
    const stdDev = inputs.desviosPadrao[key];
    if (key === 'precoBoiMagro' || key === 'precoConcentrado') {
      distParams[key] = estimateLogLogisticParams(mean, stdDev);
    } else if (key === 'precoBoiGordo') {
      distParams[key] = estimateLaplaceParams(mean, stdDev);
    } else if (key === 'precoVolumoso') {
      distParams[key] = estimatePearson5Params(mean, stdDev);
    }
  });

  // Gerar amostras LHS estratificadas independentes em U(0,1) e Z ~ N(0,1)
  const independentU: number[][] = Array.from({ length: nKeys }, () => {
    const samples: number[] = [];
    for (let i = 0; i < safeIterations; i++) {
      samples.push(Math.max(0.0001, Math.min(0.9999, (i + rng.random()) / safeIterations)));
    }
    shuffleArray(samples, rng);
    return samples;
  });

  const independentZ: number[][] = independentU.map(row => row.map(u => inverseNormalCDF(u, 0, 1)));

  // Para Cópulas Arquimedianas (Clayton / Gumbel), identificar variáveis com correlação ativa
  // e calcular theta a partir dos pares efetivamente correlacionados (evitando diluição por zeros)
  const isCorrelatedVar = Array(nKeys).fill(false);
  let posCorrSum = 0;
  let posCorrCount = 0;
  let absCorrSum = 0;
  let absCorrCount = 0;

  for (let i = 0; i < nKeys; i++) {
    for (let j = i + 1; j < nKeys; j++) {
      const c = rawCorrMatrix[i][j];
      if (Math.abs(c) > 0.01) {
        isCorrelatedVar[i] = true;
        isCorrelatedVar[j] = true;
        absCorrSum += Math.abs(c);
        absCorrCount++;
        if (c > 0.01) {
          posCorrSum += c;
          posCorrCount++;
        }
      }
    }
  }

  const activeCorr = posCorrCount > 0
    ? Math.min(0.95, posCorrSum / posCorrCount)
    : (absCorrCount > 0 ? Math.min(0.95, absCorrSum / absCorrCount) : 0);
  const tauEquiv = Math.max(0.05, Math.min(0.9, (2 / Math.PI) * Math.asin(activeCorr)));
  const thetaClayton = activeCorr > 0.01 ? Math.max(0.25, (2 * tauEquiv) / (1 - tauEquiv)) : 0.05;
  const thetaGumbel = activeCorr > 0.01 ? Math.max(1.2, 1 / (1 - tauEquiv)) : 1.05;

  // Sign orientation relative to dominant correlated anchor (supports negative pair signs in Archimedean mode)
  let anchorIdx = 0;
  let maxRowAbs = -1;
  for (let i = 0; i < nKeys; i++) {
    const rowSum = rawCorrMatrix[i].reduce((s, v, j) => (i === j ? s : s + Math.abs(v)), 0);
    if (rowSum > maxRowAbs) {
      maxRowAbs = rowSum;
      anchorIdx = i;
    }
  }
  const archSignFlip = Array.from({ length: nKeys }, (_, i) => i !== anchorIdx && rawCorrMatrix[anchorIdx][i] < -0.1);

  // Construir matriz de escores da cópula (nKeys x safeIterations) para pareamento LHS (Iman-Conover)
  const copulaScores: number[][] = Array.from({ length: nKeys }, () => new Array<number>(safeIterations));

  for (let i = 0; i < safeIterations; i++) {
    if (copulaType === 'gaussian' || copulaType === 'spearman') {
      for (let row = 0; row < nKeys; row++) {
        let zCorr = 0;
        for (let col = 0; col <= row; col++) {
          zCorr += L[row][col] * independentZ[col][i];
        }
        copulaScores[row][i] = zCorr;
      }
    } else if (copulaType === 'clayton' && activeCorr > 0.01) {
      const v = randomGamma(1 / thetaClayton, 1, rng);
      for (let row = 0; row < nKeys; row++) {
        if (!isCorrelatedVar[row]) {
          copulaScores[row][i] = independentU[row][i];
        } else {
          const uRaw = Math.max(1e-12, Math.min(1 - 1e-12, independentU[row][i]));
          const e = -Math.log(uRaw);
          const uClayton = Math.pow(1 + e / Math.max(1e-12, v), -1 / thetaClayton);
          copulaScores[row][i] = archSignFlip[row] ? 1 - uClayton : uClayton;
        }
      }
    } else if (copulaType === 'gumbel' && activeCorr > 0.01) {
      const alpha = 1 / thetaGumbel;
      const v = randomPositiveStable(alpha, rng);
      for (let row = 0; row < nKeys; row++) {
        if (!isCorrelatedVar[row]) {
          copulaScores[row][i] = independentU[row][i];
        } else {
          const uRaw = Math.max(1e-12, Math.min(1 - 1e-12, independentU[row][i]));
          const e = -Math.log(uRaw);
          const uGumbel = Math.exp(-Math.pow(e / Math.max(1e-12, v), alpha));
          copulaScores[row][i] = archSignFlip[row] ? 1 - uGumbel : uGumbel;
        }
      }
    } else {
      for (let row = 0; row < nKeys; row++) {
        copulaScores[row][i] = independentU[row][i];
      }
    }
  }

  // Gerar marginais estratificadas exatas LHS e impor estrutura da cópula via pareamento de postos (Iman-Conover)
  const lhsSamples: Record<string, number[]> = {};
  keysToSimulate.forEach((key, idx) => {
    const mean = (inputs as any)[key];
    const stdDev = inputs.desviosPadrao[key];
    const marginalDraw = independentU[idx].map(u => sampleMarginalValue(key, u, mean, stdDev, distParams));
    lhsSamples[key] = copulaType === 'independent'
      ? marginalDraw
      : rankReorderColumn(marginalDraw, copulaScores[idx]);
  });

  // Coletar amostras para visualização (limitar a 500 pontos para performance)
  const correlationSamples: Record<string, { x: number; y: number; nameX: string; nameY: string }[]> = {};
  const sampleSize = Math.min(500, safeIterations);

  for (let i = 0; i < nKeys; i++) {
    for (let j = i + 1; j < nKeys; j++) {
      const keyX = keysToSimulate[i];
      const keyY = keysToSimulate[j];
      const corr = corrMatrix[i][j];

      if (Math.abs(corr) > 0.05 || (keyX === 'precoBoiMagro' && keyY === 'precoBoiGordo')) {
        const pairKey = `${keyX}_${keyY}`;
        correlationSamples[pairKey] = [];
        for (let s = 0; s < sampleSize; s++) {
          correlationSamples[pairKey].push({
            x: lhsSamples[keyX][s],
            y: lhsSamples[keyY][s],
            nameX: NOMES_AMIGAVEIS[keyX] || keyX,
            nameY: NOMES_AMIGAVEIS[keyY] || keyY
          });
        }
      }
    }
  }

  // Para análise de sensibilidade
  const inputVariations: Record<string, number[]> = {};
  keysToSimulate.forEach(key => {
    inputVariations[key] = [];
  });

  const iterationsData: LHSIteration[] = [];

  for (let i = 0; i < safeIterations; i++) {
    const rawInputs: SimulationInputs = { ...inputs };

    keysToSimulate.forEach((key) => {
      (rawInputs as any)[key] = lhsSamples[key][i];
    });

    const simulatedInputs = sanitizeSimulatedInputs(rawInputs, inputs, keysToSimulate);
    const iterationInputs: Record<string, number> = {};
    keysToSimulate.forEach((key) => {
      const val = (simulatedInputs as any)[key];
      iterationInputs[key] = val;
      inputVariations[key].push(val);
    });

    const sim = calculateSimulation(simulatedInputs);
    results.push(sim.vpl);
    iterationsData.push({
      id: i + 1,
      inputs: iterationInputs,
      vpl: sim.vpl,
      lucro: sim.lucro,
      tir: sim.tir
    });
    if (sim.vpl < 0) prejuizos++;
  }

  // Cálculo de Sensibilidade (Correlação de Pearson entre cada input e o VPL)
  const sensibilidade = Object.keys(inputVariations).map(key => {
    const x = inputVariations[key];
    const y = results;
    const n = x.length;

    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, idx) => sum + xi * y[idx], 0);
    const sumX2 = x.reduce((a, b) => a + b * b, 0);
    const sumY2 = y.reduce((a, b) => a + b * b, 0);

    const varPart = (n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY);
    const denominator = varPart > 0 ? Math.sqrt(varPart) : 0;
    const numerator = n * sumXY - sumX * sumY;

    const correlation = denominator === 0 ? 0 : Math.max(-1, Math.min(1, numerator / denominator));

    return {
      nome: NOMES_AMIGAVEIS[key] || key,
      impacto: correlation
    };
  })
  .filter(s => Math.abs(s.impacto) > 0.01)
  .sort((a, b) => Math.abs(b.impacto) - Math.abs(a.impacto));

  // Cálculo de Regressão Múltipla (Standardized Betas)
  const regressionData = calculateMultipleRegression(inputVariations, results);

  const sortedVpls = [...results].sort((a, b) => a - b);
  const vplMedio = sortedVpls.reduce((a, b) => a + b, 0) / safeIterations;
  const lucroMedio = iterationsData.reduce((a, b) => a + b.lucro, 0) / safeIterations;
  const tirMedia = iterationsData.reduce((a, b) => a + b.tir, 0) / safeIterations;
  const vplMinimo = sortedVpls[0];
  const vplMaximo = sortedVpls[safeIterations - 1];

  const vplP10 = sortedVpls[Math.min(safeIterations - 1, Math.floor(safeIterations * 0.10))];
  const vplP90 = sortedVpls[Math.min(safeIterations - 1, Math.floor(safeIterations * 0.90))];
  const vplP5 = sortedVpls[Math.min(safeIterations - 1, Math.floor(safeIterations * 0.05))];
  const vplP95 = sortedVpls[Math.min(safeIterations - 1, Math.floor(safeIterations * 0.95))];
  const vplP50 = sortedVpls[Math.min(safeIterations - 1, Math.floor(safeIterations * 0.50))];

  const probabilidadeVplNegativo = (prejuizos / safeIterations) * 100;

  // Cálculo de Desvio Padrão e Coeficiente de Variação
  const variancia = sortedVpls.reduce((acc, val) => acc + Math.pow(val - vplMedio, 2), 0) / safeIterations;
  const desvioPadrao = Math.sqrt(variancia);
  const coeficienteVariacao = Math.abs(vplMedio) > 1e-6 ? (desvioPadrao / Math.abs(vplMedio)) * 100 : 0;

  // Criar histograma
  const numBins = 15;
  const binSize = (vplMaximo - vplMinimo) / numBins;
  const histograma = [];

  for (let i = 0; i < numBins; i++) {
    const start = vplMinimo + i * binSize;
    const end = start + binSize;
    const count = binSize === 0
      ? (i === 0 ? sortedVpls.length : 0)
      : sortedVpls.filter(r => (i === numBins - 1 ? r >= start && r <= end : r >= start && r < end)).length;
    histograma.push({
      faixa: `${Math.round(start)} a ${Math.round(end)}`,
      frequencia: count,
      valor: (start + end) / 2
    });
  }

  // Cálculo de Morris OAT (multi-dimensional random trajectories)
  const morris = calculateMorrisSensitivity(inputs, keysToSimulate, rng);

  // Cálculo de Sobol (Saltelli/Jansen variance decomposition)
  const sobol = calculateSobolSensitivity(inputs, keysToSimulate, rng);

  const generateTechnicalOpinion = (res: any, simInputs: SimulationInputs) => {
    const probPrejuizo = res.probabilidadePrejuizo;
    const copula = simInputs.copulaType || 'gaussian';

    let nivelRisco: 'baixo' | 'moderado' | 'alto' = 'moderado';
    if (probPrejuizo < 10) {
      nivelRisco = 'baixo';
    } else if (probPrejuizo > 20) {
      nivelRisco = 'alto';
    } else {
      nivelRisco = 'moderado';
    }

    const titulo = "Parecer Técnico de Risco";
    let texto = "";

    if (copula === 'gaussian') {
      texto = `A análise utilizou Correlação Linear (Cópula Gaussiana). Este modelo é adequado para capturar a dependência média entre variáveis. Com uma probabilidade de prejuízo de ${probPrejuizo.toFixed(1)}%, o projeto apresenta um perfil de risco ${nivelRisco}. `;
    } else if (copula === 'spearman') {
      texto = `A análise utilizou a Correlação de Postos de Spearman. Este modelo é robusto a outliers e captura relações não-lineares, mas que mantêm a ordem (monotônicas). Com uma probabilidade de prejuízo de ${probPrejuizo.toFixed(1)}%, o projeto apresenta um perfil de risco ${nivelRisco}. `;
    } else if (copula === 'clayton') {
      texto = `A análise utilizou Cópula de Clayton, que enfatiza a dependência de cauda inferior. Isso significa que o modelo simulou cenários onde preços de compra e venda caem simultaneamente com mais frequência, sendo um teste de estresse mais rigoroso para crises de mercado (risco de VPL negativo: ${probPrejuizo.toFixed(1)}%). `;
    } else if (copula === 'gumbel') {
      texto = `A análise utilizou Cópula de Gumbel, focada em dependência de cauda superior. Este modelo simula com mais peso cenários onde custos (como milho e reposição) sobem simultaneamente, testando a resiliência do caixa a choques inflacionários (risco de VPL negativo: ${probPrejuizo.toFixed(1)}%). `;
    } else {
      texto = `A análise assumiu independência total entre as variáveis (risco de VPL negativo: ${probPrejuizo.toFixed(1)}%). Note que isso pode subestimar o risco real, pois no mercado pecuário os preços de compra e venda costumam ser altamente correlacionados. `;
    }

    if (nivelRisco === 'alto') {
      texto += "Recomenda-se cautela e estratégias de hedge (travas de preço) para mitigar a volatilidade observada.";
    } else if (nivelRisco === 'baixo') {
      texto += "Os indicadores sugerem uma operação resiliente com baixa probabilidade de retornos negativos sob as condições simuladas.";
    } else {
      texto += "O projeto demonstra viabilidade aceitável, mas requer monitoramento constante dos principais drivers de custo.";
    }

    return { titulo, texto, nivelRisco };
  };

  const resultsObj: LHSSimulationResults = {
    probabilidadeVplNegativo,
    probabilidadePrejuizo: probabilidadeVplNegativo,
    probabilidadePositivo: 100 - probabilidadeVplNegativo,
    vplMedio,
    vplMinimo,
    vplMaximo,
    vplP10,
    vplP90,
    vplP5,
    vplP95,
    vplP50,
    desvioPadrao,
    coeficienteVariacao,
    lucroMedio,
    tirMedia,
    histograma,
    sensibilidade,
    regressao: regressionData.betas,
    r2: regressionData.r2,
    desviosPadraoInputs: regressionData.stds,
    iteracoes: iterationsData,
    correlationSamples,
    morris,
    sobol
  };

  resultsObj.parecerTecnico = generateTechnicalOpinion(resultsObj, inputs);

  return resultsObj;
}

function calculateSobolSensitivity(inputs: SimulationInputs, keys: string[], rng: MersenneTwister): SobolResult[] {
  const N = 350; // Amostragem LHS estratificada para estimativa estável Saltelli/Jansen
  const k = keys.length;
  if (k === 0) return [];
  const results: SobolResult[] = [];

  const distParams: Record<string, any> = {};
  keys.forEach(key => {
    const mean = (inputs as any)[key];
    const stdDev = inputs.desviosPadrao[key];
    if (key === 'precoBoiMagro' || key === 'precoConcentrado') {
      distParams[key] = estimateLogLogisticParams(mean, stdDev);
    } else if (key === 'precoBoiGordo') {
      distParams[key] = estimateLaplaceParams(mean, stdDev);
    } else if (key === 'precoVolumoso') {
      distParams[key] = estimatePearson5Params(mean, stdDev);
    }
  });

  const buildStratifiedMatrix = () => {
    const cols = keys.map(key => {
      const mean = (inputs as any)[key];
      const stdDev = inputs.desviosPadrao[key];
      const vals: number[] = [];
      for (let r = 0; r < N; r++) {
        const p = (r + rng.random()) / N;
        vals.push(sampleMarginalValue(key, p, mean, stdDev, distParams));
      }
      shuffleArray(vals, rng);
      return vals;
    });
    return Array.from({ length: N }, (_, r) => cols.map(c => c[r]));
  };

  // 1. Matrizes estratificadas independentes A e B (N x k)
  const A = buildStratifiedMatrix();
  const B = buildStratifiedMatrix();

  const evalRow = (row: number[]) => {
    const raw: SimulationInputs = { ...inputs };
    keys.forEach((key, idx) => {
      (raw as any)[key] = row[idx];
    });
    const sanitized = sanitizeSimulatedInputs(raw, inputs, keys);
    return calculateSimulation(sanitized).vpl;
  };

  // 2. Calcular Y_A e Y_B
  const Y_A = A.map(evalRow);
  const Y_B = B.map(evalRow);

  const combined = [...Y_A, ...Y_B];
  const meanY = combined.reduce((a, b) => a + b, 0) / (2 * N);
  const varY = combined.reduce((a, b) => a + Math.pow(b - meanY, 2), 0) / (2 * N);

  if (varY <= 1e-9) return [];

  // Centered arrays improve numerical precision when |E[Y]| >> SD[Y]
  const dYA = Y_A.map(y => y - meanY);
  const dYB = Y_B.map(y => y - meanY);

  // 3. Calcular S1 (Saltelli 2010) e ST (Jansen 1999)
  for (let i = 0; i < k; i++) {
    const Y_Ci = A.map((rowA, rowIdx) => {
      const mixedRow = rowA.map((v, colIdx) => (colIdx === i ? B[rowIdx][colIdx] : v));
      return evalRow(mixedRow);
    });

    let sumS1 = 0;
    let sumST = 0;
    for (let j = 0; j < N; j++) {
      const dYCi = Y_Ci[j] - meanY;
      sumS1 += dYB[j] * (dYCi - dYA[j]);
      const diff = Y_A[j] - Y_Ci[j];
      sumST += diff * diff;
    }

    const rawS1 = (sumS1 / N) / varY;
    const rawST = (sumST / (2 * N)) / varY;
    const s1 = Math.max(0, Math.min(1, rawS1));
    const st = Math.max(s1, Math.min(1, rawST));

    results.push({
      nome: NOMES_AMIGAVEIS[keys[i]] || keys[i],
      s1,
      st,
      interaction: Math.max(0, st - s1)
    });
  }

  return results.sort((a, b) => b.st - a.st);
}

function calculateMorrisSensitivity(inputs: SimulationInputs, keys: string[], rng: MersenneTwister): MorrisResult[] {
  const r = 30; // Número de trajetórias multidimensionais completas
  const deltaQ = 0.40; // Passo fixo no espaço quantil [0.08 .. 0.92] evita explosão nas caudas extremas
  const qLevels = [0.08, 0.22, 0.36, 0.50, 0.64, 0.78, 0.92];
  const k = keys.length;
  if (k === 0) return [];

  const distParams: Record<string, any> = {};
  keys.forEach(key => {
    const mean = (inputs as any)[key];
    const stdDev = inputs.desviosPadrao[key];
    if (key === 'precoBoiMagro' || key === 'precoConcentrado') {
      distParams[key] = estimateLogLogisticParams(mean, stdDev);
    } else if (key === 'precoBoiGordo') {
      distParams[key] = estimateLaplaceParams(mean, stdDev);
    } else if (key === 'precoVolumoso') {
      distParams[key] = estimatePearson5Params(mean, stdDev);
    }
  });

  const eeByKey: Record<string, number[]> = {};
  keys.forEach(key => { eeByKey[key] = []; });

  for (let t = 0; t < r; t++) {
    // 1. Gerar vetor base aleatório multidimensional X_base
    const qBase = keys.map(() => qLevels[Math.floor(rng.random() * qLevels.length)]);
    const xBaseVec = keys.map((key, idx) =>
      sampleMarginalValue(key, qBase[idx], (inputs as any)[key], inputs.desviosPadrao[key], distParams)
    );

    const rawBase: SimulationInputs = { ...inputs };
    keys.forEach((key, idx) => { (rawBase as any)[key] = xBaseVec[idx]; });
    const resBase = calculateSimulation(sanitizeSimulatedInputs(rawBase, inputs, keys));

    // 2. Perturbar cada variável i sobre o mesmo contexto aleatório (captura interações e não-linearidades reais)
    for (let i = 0; i < k; i++) {
      const key = keys[i];
      const goUp = qBase[i] + deltaQ <= 0.95;
      const qDelta = goUp ? qBase[i] + deltaQ : qBase[i] - deltaQ;
      const stepSigned = qDelta - qBase[i];
      const xDeltaVal = sampleMarginalValue(key, qDelta, (inputs as any)[key], inputs.desviosPadrao[key], distParams);

      const rawDelta: SimulationInputs = { ...inputs };
      keys.forEach((kName, idx) => {
        (rawDelta as any)[kName] = idx === i ? xDeltaVal : xBaseVec[idx];
      });
      const resDelta = calculateSimulation(sanitizeSimulatedInputs(rawDelta, inputs, keys));

      const ee = (resDelta.vpl - resBase.vpl) / stepSigned;
      if (Number.isFinite(ee)) {
        eeByKey[key].push(ee);
      }
    }
  }

  const results: MorrisResult[] = keys.map(key => {
    const ees = eeByKey[key];
    if (ees.length === 0) {
      return { nome: NOMES_AMIGAVEIS[key] || key, muStar: 0, sigma: 0 };
    }
    const muStar = ees.reduce((sum, ee) => sum + Math.abs(ee), 0) / ees.length;
    const mu = ees.reduce((sum, ee) => sum + ee, 0) / ees.length;
    const denom = ees.length > 1 ? ees.length - 1 : 1;
    const sigma = Math.sqrt(ees.reduce((sum, ee) => sum + Math.pow(ee - mu, 2), 0) / denom);

    return {
      nome: NOMES_AMIGAVEIS[key] || key,
      muStar,
      sigma
    };
  });

  return results.sort((a, b) => b.muStar - a.muStar);
}

function calculateMultipleRegression(X_map: Record<string, number[]>, Y: number[]) {
  const keys = Object.keys(X_map);
  const n = Y.length;
  const k_orig = keys.length;

  const stds: Record<string, number> = {};
  if (k_orig === 0 || n < 2) return { betas: [], r2: 0, stds };

  // 1. Standardize Y
  const meanY = Y.reduce((a, b) => a + b, 0) / n;
  const stdY = Math.sqrt(Y.reduce((a, b) => a + Math.pow(b - meanY, 2), 0) / n);
  if (stdY <= 1e-9) {
    keys.forEach(key => {
      const x = X_map[key];
      const meanX = x.reduce((a, b) => a + b, 0) / n;
      stds[key] = Math.sqrt(x.reduce((a, b) => a + Math.pow(b - meanX, 2), 0) / n);
    });
    return { betas: [], r2: 0, stds };
  }
  const Y_std = Y.map(y => (y - meanY) / stdY);

  // 2. Standardize X and store STDs
  const X_std_map: Record<string, number[]> = {};
  const activeKeys: string[] = [];
  keys.forEach(key => {
    const x = X_map[key];
    const meanX = x.reduce((a, b) => a + b, 0) / n;
    const stdX = Math.sqrt(x.reduce((a, b) => a + Math.pow(b - meanX, 2), 0) / n);
    stds[key] = stdX;
    if (stdX > 1e-12) {
      activeKeys.push(key);
      X_std_map[key] = x.map(xi => (xi - meanX) / stdX);
    }
  });

  if (activeKeys.length === 0) return { betas: [], r2: 0, stds };

  // 3. Identify top 8 variables for interactions (using simple correlation)
  const topVars = activeKeys.map(key => {
    const x = X_std_map[key];
    const corr = x.reduce((sum, xi, i) => sum + xi * Y_std[i], 0) / n;
    return { key, absCorr: Math.abs(corr) };
  })
  .sort((a, b) => b.absCorr - a.absCorr)
  .slice(0, 8)
  .map(c => c.key);

  // 4. Create interaction terms
  const interactionKeys: string[] = [];
  const X_interactions: Record<string, number[]> = {};

  for (let i = 0; i < topVars.length; i++) {
    for (let j = i + 1; j < topVars.length; j++) {
      const key1 = topVars[i];
      const key2 = topVars[j];
      const interactionKey = `${key1}:${key2}`;
      const interactionValues = X_std_map[key1].map((v, idx) => v * X_std_map[key2][idx]);
      const meanInt = interactionValues.reduce((a, b) => a + b, 0) / n;
      const stdInt = Math.sqrt(interactionValues.reduce((a, b) => a + Math.pow(b - meanInt, 2), 0) / n);
      if (stdInt > 1e-12) {
        interactionKeys.push(interactionKey);
        X_interactions[interactionKey] = interactionValues.map(v => (v - meanInt) / stdInt);
      }
    }
  }

  // 4b. Create squared terms for top 5 variables to capture non-linearity
  const squaredKeys: string[] = [];
  const X_squared: Record<string, number[]> = {};
  topVars.slice(0, 5).forEach(key => {
    const squaredKey = `${key}^2`;
    const squaredValues = X_std_map[key].map(v => v * v);
    const meanSq = squaredValues.reduce((a, b) => a + b, 0) / n;
    const stdSq = Math.sqrt(squaredValues.reduce((a, b) => a + Math.pow(b - meanSq, 2), 0) / n);
    if (stdSq > 1e-12) {
      squaredKeys.push(squaredKey);
      X_squared[squaredKey] = squaredValues.map(v => (v - meanSq) / stdSq);
    }
  });

  const allKeys = [...activeKeys, ...interactionKeys, ...squaredKeys];
  const k = allKeys.length;

  // 5. Build X matrix (n x k)
  const X_matrix = Array.from({ length: n }, (_, i) => [
    ...activeKeys.map(key => X_std_map[key][i]),
    ...interactionKeys.map(key => X_interactions[key][i]),
    ...squaredKeys.map(key => X_squared[key][i])
  ]);

  // 6. X'X (k x k) - Otimizado usando simetria
  const XtX = Array.from({ length: k }, () => Array(k).fill(0));
  for (let i = 0; i < k; i++) {
    for (let j = i; j < k; j++) {
      let sum = 0;
      for (let l = 0; l < n; l++) {
        sum += X_matrix[l][i] * X_matrix[l][j];
      }
      XtX[i][j] = sum;
      XtX[j][i] = sum;
    }
  }

  // 7. X'Y (k x 1)
  const XtY = Array(k).fill(0);
  for (let i = 0; i < k; i++) {
    for (let l = 0; l < n; l++) {
      XtY[i] += X_matrix[l][i] * Y_std[l];
    }
  }

  // 8. Solve (XtX + lambda*I) * Beta = XtY
  const lambda = 0.001;
  for (let i = 0; i < k; i++) {
    XtX[i][i] += lambda * n;
  }

  const Beta = solveLinearSystem(XtX, XtY);

  // 9. Calculate R2
  let rss = 0;
  let tss = 0;
  for (let i = 0; i < n; i++) {
    let y_pred = 0;
    for (let j = 0; j < k; j++) {
      y_pred += X_matrix[i][j] * Beta[j];
    }
    rss += Math.pow(Y_std[i] - y_pred, 2);
    tss += Math.pow(Y_std[i], 2);
  }
  const r2 = Math.max(0, Math.min(1, 1 - (rss / (tss || 1))));

  const betas = allKeys.map((key, i) => {
    let nome = NOMES_AMIGAVEIS[key] || key;
    if (key.includes(':')) {
      const [k1, k2] = key.split(':');
      nome = `Interação: ${NOMES_AMIGAVEIS[k1] || k1} x ${NOMES_AMIGAVEIS[k2] || k2}`;
    } else if (key.includes('^2')) {
      const baseKey = key.replace('^2', '');
      nome = `Não-linear: (${NOMES_AMIGAVEIS[baseKey] || baseKey})²`;
    }
    return {
      key,
      nome,
      beta: Beta[i]
    };
  })
  .filter(r => Math.abs(r.beta) > 0.001)
  .sort((a, b) => Math.abs(b.beta) - Math.abs(a.beta));

  return { betas, r2, stds };
}

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let max = i;
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(A[j][i]) > Math.abs(A[max][i])) max = j;
    }
    [A[i], A[max]] = [A[max], A[i]];
    [b[i], b[max]] = [b[max], b[i]];

    const pivot = Math.abs(A[i][i]) > 1e-12 ? A[i][i] : 1e-12;
    for (let j = i + 1; j < n; j++) {
      const factor = A[j][i] / pivot;
      b[j] -= factor * b[i];
      for (let k = i; k < n; k++) {
        A[j][k] -= factor * A[i][k];
      }
    }
  }

  const x = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = 0;
    for (let j = i + 1; j < n; j++) {
      sum += A[i][j] * x[j];
    }
    const diag = Math.abs(A[i][i]) > 1e-12 ? A[i][i] : 1e-12;
    x[i] = (b[i] - sum) / diag;
  }
  return x;
}
