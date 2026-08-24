/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Building2,
  Filter,
  Search,
  Download,
  Calendar,
  Layers,
  TrendingUp,
  BarChart3,
  PieChart as PieChartIcon,
  Users,
  MapPin,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Award,
  ArrowUpDown,
  Sparkles,
  RefreshCw,
  Eye,
  Info
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import * as XLSX from 'xlsx';
import { Demanda, Sistema, Indicador, Unidade, Colaborador } from '../types';

interface CasaDashboardProps {
  demandas: Demanda[];
  grupos: string[];
  indicadores: Indicador[];
  unidades: Unidade[];
  colaboradores: Colaborador[];
  initialCasaFilter?: Sistema | 'all';
  onCasaFilterChange?: (casa: Sistema | 'all') => void;
  onOpenImportModal: () => void;
}

export function CasaDashboard({
  demandas,
  grupos,
  indicadores,
  unidades,
  colaboradores,
  initialCasaFilter = 'all',
  onCasaFilterChange,
  onOpenImportModal,
}: CasaDashboardProps) {
  // Filters State
  const [selectedCasa, setSelectedCasa] = useState<Sistema | 'all'>(initialCasaFilter);
  const [selectedGrupo, setSelectedGrupo] = useState<string>('all');
  const [selectedColaborador, setSelectedColaborador] = useState<string>('all');
  const [selectedUnidade, setSelectedUnidade] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7days' | 'month'>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() => {
    // Expand all groups by default
    const initial: Record<string, boolean> = {};
    grupos.forEach((g) => {
      initial[g] = true;
    });
    return initial;
  });
  const [expandedIndicator, setExpandedIndicator] = useState<string | null>(null);
  const [sortField, setSortField] = useState<'volumeTotal' | 'volumeSesc' | 'volumeSenac' | 'nome'>('volumeTotal');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'cards' | 'matrix'>('cards');

  // Handle Casa Selection
  const handleSelectCasa = (casa: Sistema | 'all') => {
    setSelectedCasa(casa);
    if (onCasaFilterChange) onCasaFilterChange(casa);
  };

  // Toggle group accordion
  const toggleGroup = (grupo: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [grupo]: !prev[grupo],
    }));
  };

  const expandAll = () => {
    const all: Record<string, boolean> = {};
    grupos.forEach((g) => {
      all[g] = true;
    });
    setExpandedGroups(all);
  };

  const collapseAll = () => {
    const none: Record<string, boolean> = {};
    grupos.forEach((g) => {
      none[g] = false;
    });
    setExpandedGroups(none);
  };

  // Date Filtering Helper
  const filteredDemandasByDate = useMemo(() => {
    if (dateFilter === 'all') return demandas;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return demandas.filter((d) => {
      const itemDate = new Date(d.dataRegistro);
      if (isNaN(itemDate.getTime())) return true;

      if (dateFilter === 'today') {
        return itemDate >= startOfToday;
      }
      if (dateFilter === '7days') {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        return itemDate >= sevenDaysAgo;
      }
      if (dateFilter === 'month') {
        return itemDate.getMonth() === now.getMonth() && itemDate.getFullYear() === now.getFullYear();
      }
      return true;
    });
  }, [demandas, dateFilter]);

  // Overall Global Demandas filtered by General parameters (date, colab, unit)
  const baseDemandas = useMemo(() => {
    return filteredDemandasByDate.filter((d) => {
      if (selectedColaborador !== 'all' && d.colaboradorNome !== selectedColaborador) {
        return false;
      }
      if (selectedUnidade !== 'all' && d.unidade !== selectedUnidade) {
        return false;
      }
      if (selectedGrupo !== 'all' && d.grupo !== selectedGrupo) {
        return false;
      }
      return true;
    });
  }, [filteredDemandasByDate, selectedColaborador, selectedUnidade, selectedGrupo]);

  // Specific Demandas for current Casa
  const currentCasaDemandas = useMemo(() => {
    if (selectedCasa === 'all') return baseDemandas;
    return baseDemandas.filter((d) => d.sistema === selectedCasa);
  }, [baseDemandas, selectedCasa]);

  // Aggregated Volume Statistics by Casa
  const totalVolumeGeral = useMemo(() => {
    return baseDemandas.reduce((acc, d) => acc + d.quantidade, 0);
  }, [baseDemandas]);

  const volumePorCasa = useMemo(() => {
    let sesc = 0;
    let senac = 0;
    let misto = 0;

    baseDemandas.forEach((d) => {
      if (d.sistema === 'Sesc') sesc += d.quantidade;
      else if (d.sistema === 'Senac') senac += d.quantidade;
      else misto += d.quantidade;
    });

    return {
      Sesc: sesc,
      Senac: senac,
      'Sesc/Senac': misto,
      total: sesc + senac + misto,
      percSesc: (sesc + senac + misto) > 0 ? Math.round((sesc / (sesc + senac + misto)) * 100) : 0,
      percSenac: (sesc + senac + misto) > 0 ? Math.round((senac / (sesc + senac + misto)) * 100) : 0,
      percMisto: (sesc + senac + misto) > 0 ? Math.round((misto / (sesc + senac + misto)) * 100) : 0,
    };
  }, [baseDemandas]);

  // Current Casa Active Stats
  const currentCasaStats = useMemo(() => {
    const volume = currentCasaDemandas.reduce((acc, d) => acc + d.quantidade, 0);
    const lancamentos = currentCasaDemandas.length;
    const unitsSet = new Set(currentCasaDemandas.map((d) => d.unidade));
    const colabsSet = new Set(currentCasaDemandas.map((d) => d.colaboradorNome));
    const indicadoresAtivosSet = new Set(currentCasaDemandas.map((d) => d.indicador));

    // Top Colab in this Casa
    const colabCounts: Record<string, number> = {};
    currentCasaDemandas.forEach((d) => {
      colabCounts[d.colaboradorNome] = (colabCounts[d.colaboradorNome] || 0) + d.quantidade;
    });
    let topColabName = 'Nenhum';
    let topColabVal = 0;
    Object.entries(colabCounts).forEach(([name, val]) => {
      if (val > topColabVal) {
        topColabVal = val;
        topColabName = name;
      }
    });

    const percentShare = totalVolumeGeral > 0 ? Math.round((volume / totalVolumeGeral) * 100) : 0;

    return {
      volume,
      lancamentos,
      unidadesCount: unitsSet.size,
      colaboradoresCount: colabsSet.size,
      indicadoresAtivosCount: indicadoresAtivosSet.size,
      mediaPorLancamento: lancamentos > 0 ? Math.round(volume / lancamentos) : 0,
      topColabName,
      topColabVal,
      percentShare,
    };
  }, [currentCasaDemandas, totalVolumeGeral]);

  // Matrix / Breakdown of ALL Registered Indicators per Casa
  const matrixIndicadores = useMemo(() => {
    // 1. Build map of all indicators with initialized zeros
    const map = new Map<
      string,
      {
        nome: string;
        grupo: string;
        volumeSesc: number;
        volumeSenac: number;
        volumeMisto: number;
        volumeTotal: number;
        lancamentosSesc: number;
        lancamentosSenac: number;
        lancamentosMisto: number;
        lancamentosTotal: number;
        unidadesSesc: Map<string, number>;
        unidadesSenac: Map<string, number>;
        unidadesMisto: Map<string, number>;
        colaboradoresMap: Map<string, number>;
        demandasIds: number[];
      }
    >();

    // Initialize with all registered indicators
    indicadores.forEach((ind) => {
      map.set(ind.nome, {
        nome: ind.nome,
        grupo: ind.grupo,
        volumeSesc: 0,
        volumeSenac: 0,
        volumeMisto: 0,
        volumeTotal: 0,
        lancamentosSesc: 0,
        lancamentosSenac: 0,
        lancamentosMisto: 0,
        lancamentosTotal: 0,
        unidadesSesc: new Map(),
        unidadesSenac: new Map(),
        unidadesMisto: new Map(),
        colaboradoresMap: new Map(),
        demandasIds: [],
      });
    });

    // Also handle any indicator from demandas that might not be in the pre-registered list
    baseDemandas.forEach((d) => {
      if (!map.has(d.indicador)) {
        map.set(d.indicador, {
          nome: d.indicador,
          grupo: d.grupo || 'Outros',
          volumeSesc: 0,
          volumeSenac: 0,
          volumeMisto: 0,
          volumeTotal: 0,
          lancamentosSesc: 0,
          lancamentosSenac: 0,
          lancamentosMisto: 0,
          lancamentosTotal: 0,
          unidadesSesc: new Map(),
          unidadesSenac: new Map(),
          unidadesMisto: new Map(),
          colaboradoresMap: new Map(),
          demandasIds: [],
        });
      }

      const item = map.get(d.indicador)!;
      item.volumeTotal += d.quantidade;
      item.lancamentosTotal += 1;
      item.demandasIds.push(d.id);

      // Colaborador counter
      item.colaboradoresMap.set(d.colaboradorNome, (item.colaboradoresMap.get(d.colaboradorNome) || 0) + d.quantidade);

      // Casa specific aggregation
      if (d.sistema === 'Sesc') {
        item.volumeSesc += d.quantidade;
        item.lancamentosSesc += 1;
        item.unidadesSesc.set(d.unidade, (item.unidadesSesc.get(d.unidade) || 0) + d.quantidade);
      } else if (d.sistema === 'Senac') {
        item.volumeSenac += d.quantidade;
        item.lancamentosSenac += 1;
        item.unidadesSenac.set(d.unidade, (item.unidadesSenac.get(d.unidade) || 0) + d.quantidade);
      } else {
        item.volumeMisto += d.quantidade;
        item.lancamentosMisto += 1;
        item.unidadesMisto.set(d.unidade, (item.unidadesMisto.get(d.unidade) || 0) + d.quantidade);
      }
    });

    let list = Array.from(map.values());

    // Filter by Search Term
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.nome.toLowerCase().includes(term) ||
          item.grupo.toLowerCase().includes(term)
      );
    }

    // Filter by Casa if specific Casa is selected
    if (selectedCasa !== 'all') {
      if (selectedCasa === 'Sesc') {
        list = list.filter((item) => item.volumeSesc > 0 || !searchTerm);
      } else if (selectedCasa === 'Senac') {
        list = list.filter((item) => item.volumeSenac > 0 || !searchTerm);
      } else if (selectedCasa === 'Sesc/Senac') {
        list = list.filter((item) => item.volumeMisto > 0 || !searchTerm);
      }
    }

    // Sorting
    list.sort((a, b) => {
      let comparison = 0;
      if (sortField === 'volumeTotal') comparison = b.volumeTotal - a.volumeTotal;
      else if (sortField === 'volumeSesc') comparison = b.volumeSesc - a.volumeSesc;
      else if (sortField === 'volumeSenac') comparison = b.volumeSenac - a.volumeSenac;
      else if (sortField === 'nome') comparison = a.nome.localeCompare(b.nome);

      return sortOrder === 'desc' ? comparison : -comparison;
    });

    return list;
  }, [indicadores, baseDemandas, searchTerm, selectedCasa, sortField, sortOrder]);

  // Group Indicators by Group Category for Accordion/Card View
  const groupedIndicadores = useMemo(() => {
    const groupsMap: Record<
      string,
      {
        grupo: string;
        itens: typeof matrixIndicadores;
        totalVolume: number;
        volumeSesc: number;
        volumeSenac: number;
        volumeMisto: number;
      }
    > = {};

    // Initialize all existing groups so they appear in structure
    grupos.forEach((g) => {
      groupsMap[g] = {
        grupo: g,
        itens: [],
        totalVolume: 0,
        volumeSesc: 0,
        volumeSenac: 0,
        volumeMisto: 0,
      };
    });

    // Populate with matrix indicators
    matrixIndicadores.forEach((ind) => {
      if (!groupsMap[ind.grupo]) {
        groupsMap[ind.grupo] = {
          grupo: ind.grupo,
          itens: [],
          totalVolume: 0,
          volumeSesc: 0,
          volumeSenac: 0,
          volumeMisto: 0,
        };
      }

      groupsMap[ind.grupo].itens.push(ind);
      groupsMap[ind.grupo].totalVolume += ind.volumeTotal;
      groupsMap[ind.grupo].volumeSesc += ind.volumeSesc;
      groupsMap[ind.grupo].volumeSenac += ind.volumeSenac;
      groupsMap[ind.grupo].volumeMisto += ind.volumeMisto;
    });

    // Convert to array and sort groups by volume or name
    return Object.values(groupsMap).filter((g) => {
      if (selectedGrupo !== 'all' && g.grupo !== selectedGrupo) return false;
      return g.itens.length > 0;
    });
  }, [grupos, matrixIndicadores, selectedGrupo]);

  // Chart 1: Top 10 Indicadores for current Casa
  const top10ChartData = useMemo(() => {
    const activeList = matrixIndicadores.filter((item) => {
      if (selectedCasa === 'Sesc') return item.volumeSesc > 0;
      if (selectedCasa === 'Senac') return item.volumeSenac > 0;
      if (selectedCasa === 'Sesc/Senac') return item.volumeMisto > 0;
      return item.volumeTotal > 0;
    });

    // Sort by current casa volume
    const sorted = [...activeList].sort((a, b) => {
      if (selectedCasa === 'Sesc') return b.volumeSesc - a.volumeSesc;
      if (selectedCasa === 'Senac') return b.volumeSenac - a.volumeSenac;
      if (selectedCasa === 'Sesc/Senac') return b.volumeMisto - a.volumeMisto;
      return b.volumeTotal - a.volumeTotal;
    });

    return sorted.slice(0, 10).map((item) => ({
      name: item.nome.length > 22 ? `${item.nome.substring(0, 22)}...` : item.nome,
      fullName: item.nome,
      grupo: item.grupo,
      volumeTotal: item.volumeTotal,
      volumeSesc: item.volumeSesc,
      volumeSenac: item.volumeSenac,
      volumeMisto: item.volumeMisto,
      volumeAtual:
        selectedCasa === 'Sesc'
          ? item.volumeSesc
          : selectedCasa === 'Senac'
          ? item.volumeSenac
          : selectedCasa === 'Sesc/Senac'
          ? item.volumeMisto
          : item.volumeTotal,
    }));
  }, [matrixIndicadores, selectedCasa]);

  // Chart 2: Group Volume Distribution Donut
  const groupDistributionData = useMemo(() => {
    const counts: Record<string, number> = {};

    currentCasaDemandas.forEach((d) => {
      counts[d.grupo] = (counts[d.grupo] || 0) + d.quantidade;
    });

    const colors = [
      '#2563EB', // Blue
      '#EA580C', // Orange
      '#7C3AED', // Purple
      '#059669', // Green
      '#D97706', // Amber
      '#0891B2', // Cyan
      '#DB2777', // Pink
      '#4B5563', // Slate
    ];

    return Object.entries(counts)
      .map(([name, value], idx) => ({
        name,
        value,
        color: colors[idx % colors.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [currentCasaDemandas]);

  // Chart 3: Top Units for current Casa
  const topUnitsData = useMemo(() => {
    const counts: Record<string, number> = {};

    currentCasaDemandas.forEach((d) => {
      counts[d.unidade] = (counts[d.unidade] || 0) + d.quantidade;
    });

    return Object.entries(counts)
      .map(([name, value]) => ({
        name: name.length > 20 ? `${name.substring(0, 20)}...` : name,
        fullName: name,
        value,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [currentCasaDemandas]);

  // Ranking of Collaborators for current Casa
  const rankingColaboradores = useMemo(() => {
    const map = new Map<string, { nome: string; funcao: string; total: number; lancamentos: number; topIndicador: string }>();

    currentCasaDemandas.forEach((d) => {
      if (!map.has(d.colaboradorNome)) {
        map.set(d.colaboradorNome, {
          nome: d.colaboradorNome,
          funcao: d.funcao,
          total: 0,
          lancamentos: 0,
          topIndicador: '',
        });
      }

      const item = map.get(d.colaboradorNome)!;
      item.total += d.quantidade;
      item.lancamentos += 1;
    });

    const list = Array.from(map.values()).sort((a, b) => b.total - a.total);
    const maxVal = list.length > 0 ? list[0].total : 1;

    return list.map((c) => ({
      ...c,
      percent: Math.round((c.total / maxVal) * 100),
    }));
  }, [currentCasaDemandas]);

  // Export Matrix to Excel (.xlsx)
  const handleExportCasaExcel = () => {
    const dataToExport = matrixIndicadores.map((item) => ({
      'Grupo de Atividade': item.grupo,
      'Indicador Operacional': item.nome,
      'Volume Sesc': item.volumeSesc,
      'Lançamentos Sesc': item.lancamentosSesc,
      'Volume Senac': item.volumeSenac,
      'Lançamentos Senac': item.lancamentosSenac,
      'Volume Sesc/Senac (Misto)': item.volumeMisto,
      'Lançamentos Sesc/Senac': item.lancamentosMisto,
      'Volume Total': item.volumeTotal,
      'Total de Lançamentos': item.lancamentosTotal,
      '% Part. Volume Geral': totalVolumeGeral > 0 ? `${((item.volumeTotal / totalVolumeGeral) * 100).toFixed(1)}%` : '0%',
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    ws['!cols'] = [
      { wch: 30 },
      { wch: 35 },
      { wch: 15 },
      { wch: 18 },
      { wch: 15 },
      { wch: 18 },
      { wch: 22 },
      { wch: 22 },
      { wch: 15 },
      { wch: 20 },
      { wch: 20 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Indicadores por Casa');
    
    // Add summary tab
    const summaryData = [
      { 'Métrica': 'Casa Selecionada', 'Valor': selectedCasa === 'all' ? 'Todas as Casas' : selectedCasa },
      { 'Métrica': 'Volume Total Sesc', 'Valor': volumePorCasa.Sesc },
      { 'Métrica': 'Volume Total Senac', 'Valor': volumePorCasa.Senac },
      { 'Métrica': 'Volume Total Sesc/Senac', 'Valor': volumePorCasa['Sesc/Senac'] },
      { 'Métrica': 'Volume Total Consolidado', 'Valor': volumePorCasa.total },
      { 'Métrica': 'Indicadores Cadastrados', 'Valor': indicadores.length },
      { 'Métrica': 'Grupos Cadastrados', 'Valor': grupos.length },
      { 'Métrica': 'Data do Relatório', 'Valor': new Date().toLocaleDateString('pt-BR') },
    ];
    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumo Executivo');

    const fileName = `dashboard_indicadores_por_casa_${selectedCasa.toLowerCase().replace('/', '_')}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  return (
    <div className="space-y-6 animate-fadeIn" id="casa-dashboard-root">
      {/* 1. TOP EXECUTIVE HEADER BANNER */}
      <div className="dark-card glow-card p-5 sm:p-6 rounded-2xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20 shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Dashboard de Indicadores por Casa
                  </h2>
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-sky-500/10 text-sky-400 border border-sky-500/20 uppercase">
                    Sesc & Senac
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Análise detalhada de todos os indicadores operacionais segregados por instituição e grupo.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Export & Import Buttons */}
          <div className="flex items-center flex-wrap gap-2.5 self-start lg:self-center">
            <button
              onClick={handleExportCasaExcel}
              id="btn-export-casa-dashboard-excel"
              className="py-2 px-3.5 rounded-xl text-xs font-bold bg-[#0B142C] hover:bg-emerald-950/40 text-emerald-400 border border-emerald-500/30 transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
              title="Baixar planilha com a matriz de todos os indicadores por Casa"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Exportar Matriz Excel</span>
            </button>

            <button
              onClick={onOpenImportModal}
              className="py-2 px-3.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 active:scale-95 text-white transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <Sparkles className="w-4 h-4" />
              <span>Subir Planilha</span>
            </button>
          </div>
        </div>

        {/* 2. INSTITUTION TABS SELECTOR (CASA SELECTOR) */}
        <div className="mt-6 pt-5 border-t border-[#1E2D5A] flex flex-wrap items-center gap-2" id="casa-selector-tabs">
          <button
            type="button"
            onClick={() => handleSelectCasa('all')}
            className={`py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border ${
              selectedCasa === 'all'
                ? 'bg-sky-600 text-white border-sky-500 shadow-md ring-2 ring-sky-500/20'
                : 'bg-[#0B142C] text-slate-300 hover:bg-[#111C3A] hover:text-white border-[#1E2D5A]'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Todas as Casas (Consolidado)</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${selectedCasa === 'all' ? 'bg-sky-800 text-white' : 'bg-[#16254A] text-sky-300'}`}>
              {volumePorCasa.total.toLocaleString('pt-BR')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectCasa('Sesc')}
            className={`py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border ${
              selectedCasa === 'Sesc'
                ? 'bg-blue-600 text-white border-blue-500 shadow-md ring-2 ring-blue-500/20'
                : 'bg-[#0B142C] text-blue-300 hover:bg-[#111C3A] hover:text-white border-[#1E2D5A]'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-blue-400 shrink-0" />
            <span>Sesc Ceará</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${selectedCasa === 'Sesc' ? 'bg-blue-800 text-white' : 'bg-[#16254A] text-blue-300'}`}>
              {volumePorCasa.Sesc.toLocaleString('pt-BR')} ({volumePorCasa.percSesc}%)
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectCasa('Senac')}
            className={`py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border ${
              selectedCasa === 'Senac'
                ? 'bg-orange-600 text-white border-orange-500 shadow-md ring-2 ring-orange-500/20'
                : 'bg-[#0B142C] text-orange-300 hover:bg-[#111C3A] hover:text-white border-[#1E2D5A]'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-orange-400 shrink-0" />
            <span>Senac Ceará</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${selectedCasa === 'Senac' ? 'bg-orange-800 text-white' : 'bg-[#16254A] text-orange-300'}`}>
              {volumePorCasa.Senac.toLocaleString('pt-BR')} ({volumePorCasa.percSenac}%)
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectCasa('Sesc/Senac')}
            className={`py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border ${
              selectedCasa === 'Sesc/Senac'
                ? 'bg-purple-600 text-white border-purple-500 shadow-md ring-2 ring-purple-500/20'
                : 'bg-[#0B142C] text-purple-300 hover:bg-[#111C3A] hover:text-white border-[#1E2D5A]'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-purple-400 shrink-0" />
            <span>Sesc/Senac (Integrado)</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${selectedCasa === 'Sesc/Senac' ? 'bg-purple-800 text-white' : 'bg-[#16254A] text-purple-300'}`}>
              {volumePorCasa['Sesc/Senac'].toLocaleString('pt-BR')} ({volumePorCasa.percMisto}%)
            </span>
          </button>
        </div>
      </div>

      {/* 3. EXECUTIVE KPI CARDS ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="casa-kpi-cards">
        {/* Card 1: Total Volume */}
        <div className="dark-card glow-card p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="label-tiny">Volume {selectedCasa === 'all' ? 'Consolidado' : selectedCasa}</span>
            <div className={`p-2 rounded-xl ${selectedCasa === 'Sesc' ? 'bg-blue-500/10 text-blue-400' : selectedCasa === 'Senac' ? 'bg-orange-500/10 text-orange-400' : selectedCasa === 'Sesc/Senac' ? 'bg-purple-500/10 text-purple-400' : 'bg-sky-500/10 text-sky-400'}`}>
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="stat-val font-display block text-white">
              {currentCasaStats.volume.toLocaleString('pt-BR')}
            </span>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-400 font-medium">
              <span>{currentCasaStats.lancamentos} lançamentos realizados</span>
              {selectedCasa !== 'all' && (
                <span className="font-bold text-sky-300">({currentCasaStats.percentShare}% do total)</span>
              )}
            </div>
          </div>
        </div>

        {/* Card 2: Indicadores Ativos */}
        <div className="dark-card glow-card p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="label-tiny">Indicadores Ativos</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-1.5">
              <span className="stat-val font-display text-emerald-400">
                {currentCasaStats.indicadoresAtivosCount}
              </span>
              <span className="text-xs text-slate-400 font-semibold">
                / {indicadores.length} cadastrados
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium mt-1">
              {Math.round((currentCasaStats.indicadoresAtivosCount / (indicadores.length || 1)) * 100)}% de cobertura no período
            </p>
          </div>
        </div>

        {/* Card 3: Unidades Atendidas */}
        <div className="dark-card glow-card p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="label-tiny">Unidades Impactadas</span>
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="stat-val font-display text-sky-400">
              {currentCasaStats.unidadesCount}
            </span>
            <p className="text-[11px] text-slate-400 font-medium mt-1">
              {currentCasaStats.colaboradoresCount} colaboradores atuando na frente
            </p>
          </div>
        </div>

        {/* Card 4: Destaque na Casa */}
        <div className="dark-card glow-card p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="label-tiny">Colaborador Destaque</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-base sm:text-lg font-bold font-display text-white truncate block">
              {currentCasaStats.topColabName}
            </span>
            <p className="text-[11px] text-amber-400 font-bold mt-1">
              {currentCasaStats.topColabVal.toLocaleString('pt-BR')} itens entregues
            </p>
          </div>
        </div>
      </div>

      {/* 4. FILTERS & SEARCH TOOLBAR */}
      <div className="dark-card glow-card p-4 sm:p-5 rounded-2xl space-y-4" id="casa-filters-toolbar">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Instant Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar indicador ou grupo de atividade..."
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-[#0B142C] border border-[#1E2D5A] focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all text-white placeholder:text-slate-500"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white font-bold cursor-pointer"
              >
                Limpar
              </button>
            )}
          </div>

          {/* Quick Period Buttons */}
          <div className="flex items-center flex-wrap gap-1.5">
            <span className="text-[11px] font-bold text-slate-400 mr-1 flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              Período:
            </span>
            {(
              [
                { id: 'all', label: 'Todo o Período' },
                { id: 'today', label: 'Hoje' },
                { id: '7days', label: '7 Dias' },
                { id: 'month', label: 'Este Mês' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setDateFilter(p.id)}
                className={`py-1 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  dateFilter === p.id
                    ? 'bg-sky-600 text-white shadow-2xs font-bold'
                    : 'bg-[#0B142C] text-slate-400 hover:bg-[#111C3A] hover:text-white border border-[#1E2D5A]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dropdown Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#1E2D5A]">
          {/* Filter Grupo */}
          <div>
            <label className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 block">
              Grupo de Atividade
            </label>
            <select
              value={selectedGrupo}
              onChange={(e) => setSelectedGrupo(e.target.value)}
              className="w-full py-1.5 px-3 rounded-xl text-xs bg-[#0B142C] border border-[#1E2D5A] text-slate-200 font-medium focus:border-sky-500 cursor-pointer"
            >
              <option value="all">Todos os Grupos ({grupos.length})</option>
              {grupos.map((g, idx) => (
                <option key={`casa-grp-${g}-${idx}`} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Colaborador */}
          <div>
            <label className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 block">
              Colaborador
            </label>
            <select
              value={selectedColaborador}
              onChange={(e) => setSelectedColaborador(e.target.value)}
              className="w-full py-1.5 px-3 rounded-xl text-xs bg-[#0B142C] border border-[#1E2D5A] text-slate-200 font-medium focus:border-sky-500 cursor-pointer"
            >
              <option value="all">Todos os Colaboradores ({colaboradores.length})</option>
              {colaboradores.map((c, idx) => (
                <option key={`casa-colab-${c.nome}-${idx}`} value={c.nome}>
                  {c.nome} ({c.funcao})
                </option>
              ))}
            </select>
          </div>

          {/* Filter Unidade */}
          <div>
            <label className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 block">
              Unidade Operacional
            </label>
            <select
              value={selectedUnidade}
              onChange={(e) => setSelectedUnidade(e.target.value)}
              className="w-full py-1.5 px-3 rounded-xl text-xs bg-[#0B142C] border border-[#1E2D5A] text-slate-200 font-medium focus:border-sky-500 cursor-pointer"
            >
              <option value="all">Todas as Unidades ({unidades.length})</option>
              {unidades.map((u, idx) => (
                <option key={`casa-un-${u.nome}-${idx}`} value={u.nome}>
                  {u.nome} ({u.sistema})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* View Toggle & Accordion Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#1E2D5A] text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium">Modo de Exibição:</span>
            <div className="flex rounded-lg border border-[#1E2D5A] bg-[#0B142C] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`py-1 px-3 rounded-md font-bold transition-all cursor-pointer ${
                  viewMode === 'cards' ? 'bg-sky-600 text-white shadow-2xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                Cards por Grupo
              </button>
              <button
                type="button"
                onClick={() => setViewMode('matrix')}
                className={`py-1 px-3 rounded-md font-bold transition-all cursor-pointer ${
                  viewMode === 'matrix' ? 'bg-sky-600 text-white shadow-2xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                Matriz Comparativa Sesc x Senac
              </button>
            </div>
          </div>

          {viewMode === 'cards' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={expandAll}
                className="text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
              >
                Expandir Todos
              </button>
              <span className="text-[#1E2D5A]">|</span>
              <button
                type="button"
                onClick={collapseAll}
                className="text-xs font-semibold text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                Recolher Todos
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 5. VISUAL CHARTS ROW (COMPARATIVE & BREAKDOWN) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="casa-charts-row">
        {/* Chart A: Top 10 Indicadores da Casa (7 cols) */}
        <div className="lg:col-span-7 dark-card glow-card p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-sky-400" />
                Top 10 Indicadores por Volume ({selectedCasa === 'all' ? 'Consolidado' : selectedCasa})
              </h3>
              <p className="text-[11px] text-slate-400">
                Atividades com maior volume absoluto registrado no período
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            {top10ChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={top10ChartData} layout="vertical" margin={{ top: 5, right: 30, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#1E2D5A" />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                  <YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 10, fill: '#E2E8F0' }} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="p-3 bg-[#0B142C] border border-[#1E2D5A] text-white rounded-xl shadow-xl text-xs space-y-1 max-w-xs">
                            <p className="font-bold text-sky-300">{data.fullName}</p>
                            <p className="text-[11px] text-slate-400">Grupo: {data.grupo}</p>
                            <div className="pt-1.5 border-t border-[#1E2D5A] space-y-0.5 text-[11px]">
                              <div className="flex justify-between gap-4">
                                <span className="text-blue-400">Sesc:</span>
                                <span className="font-bold font-mono">{data.volumeSesc.toLocaleString('pt-BR')}</span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-orange-400">Senac:</span>
                                <span className="font-bold font-mono">{data.volumeSenac.toLocaleString('pt-BR')}</span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-purple-400">Sesc/Senac:</span>
                                <span className="font-bold font-mono">{data.volumeMisto.toLocaleString('pt-BR')}</span>
                              </div>
                              <div className="flex justify-between gap-4 pt-1 border-t border-[#1E2D5A] font-bold text-white">
                                <span>Total Geral:</span>
                                <span className="font-mono text-sky-300">{data.volumeTotal.toLocaleString('pt-BR')}</span>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar
                    dataKey="volumeAtual"
                    fill={
                      selectedCasa === 'Sesc'
                        ? '#3B82F6'
                        : selectedCasa === 'Senac'
                        ? '#F97316'
                        : selectedCasa === 'Sesc/Senac'
                        ? '#A855F7'
                        : '#0284C7'
                    }
                    radius={[0, 6, 6, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <AlertCircle className="w-6 h-6 mb-1 opacity-50" />
                <span>Nenhum dado encontrado para os filtros selecionados.</span>
              </div>
            )}
          </div>
        </div>

        {/* Chart B: Distribution by Group Donut (5 cols) */}
        <div className="lg:col-span-5 dark-card glow-card p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-indigo-400" />
                Volume por Grupo ({selectedCasa === 'all' ? 'Consolidado' : selectedCasa})
              </h3>
              <p className="text-[11px] text-slate-400">
                Divisão percentual dos grupos de atividade
              </p>
            </div>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            {groupDistributionData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={groupDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {groupDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0B142C', borderColor: '#1E2D5A', color: '#fff', borderRadius: '0.75rem' }}
                    formatter={(value: any, name: any) => [
                      `${Number(value).toLocaleString('pt-BR')} itens (${
                        currentCasaStats.volume > 0
                          ? ((Number(value) / currentCasaStats.volume) * 100).toFixed(1)
                          : 0
                      }%)`,
                      name,
                    ]}
                  />
                  <Legend
                    layout="horizontal"
                    verticalAlign="bottom"
                    align="center"
                    wrapperStyle={{ fontSize: '10px', paddingTop: '10px', color: '#94A3B8' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-slate-400 text-xs">
                <span>Nenhum grupo com atividade no filtro</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 6. MAIN CONTENT SECTION: CARDS VIEW OR MATRIX VIEW */}
      {viewMode === 'cards' ? (
        /* ACCORDION CARDS BY GROUP OF INDICATORS */
        <div className="space-y-4" id="casa-indicators-grouped-view">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-400" />
              Matriz Completa de Indicadores por Grupo ({groupedIndicadores.length} grupos exibidos)
            </h3>
            <span className="text-xs text-slate-400">
              Totalizando <strong className="text-sky-300">{matrixIndicadores.length} indicadores</strong> auditados
            </span>
          </div>

          {groupedIndicadores.map((grupoObj, gIdx) => {
            const isExpanded = expandedGroups[grupoObj.grupo] !== false;

            return (
              <div
                key={`grp-card-${grupoObj.grupo}-${gIdx}`}
                className="dark-card glow-card rounded-2xl overflow-hidden transition-all"
              >
                {/* Group Accordion Header */}
                <div
                  onClick={() => toggleGroup(grupoObj.grupo)}
                  className="p-4 sm:p-5 bg-[#0B142C] hover:bg-[#111C3A] border-b border-[#1E2D5A] flex items-center justify-between gap-4 cursor-pointer select-none transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center font-bold text-xs shadow-2xs shrink-0">
                      {grupoObj.itens.length}
                    </div>
                    <div>
                      <h4 className="font-display text-sm sm:text-base font-bold text-white">
                        {grupoObj.grupo}
                      </h4>
                      <p className="text-[11px] text-slate-400 font-medium">
                        {grupoObj.itens.length} indicadores cadastrados neste grupo
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Sesc / Senac mini pills */}
                    <div className="hidden sm:flex items-center gap-2 text-[11px]">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-300 border border-blue-500/30 font-mono font-semibold">
                        Sesc: {grupoObj.volumeSesc.toLocaleString('pt-BR')}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-orange-500/10 text-orange-300 border border-orange-500/30 font-mono font-semibold">
                        Senac: {grupoObj.volumeSenac.toLocaleString('pt-BR')}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-300 border border-purple-500/30 font-mono font-semibold">
                        Misto: {grupoObj.volumeMisto.toLocaleString('pt-BR')}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-bold text-white font-display block">
                        {grupoObj.totalVolume.toLocaleString('pt-BR')}
                      </span>
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">volume total</span>
                    </div>

                    <button
                      type="button"
                      className="p-1 rounded-lg text-slate-400 hover:text-white transition-all"
                    >
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Group Indicators Body */}
                {isExpanded && (
                  <div className="p-4 sm:p-5 divide-y divide-[#15254A] space-y-3">
                    {grupoObj.itens.map((ind, indIdx) => {
                      const isDetailOpen = expandedIndicator === ind.nome;
                      const hasActivity = ind.volumeTotal > 0;
                      const percSesc = ind.volumeTotal > 0 ? (ind.volumeSesc / ind.volumeTotal) * 100 : 0;
                      const percSenac = ind.volumeTotal > 0 ? (ind.volumeSenac / ind.volumeTotal) * 100 : 0;
                      const percMisto = ind.volumeTotal > 0 ? (ind.volumeMisto / ind.volumeTotal) * 100 : 0;

                      return (
                        <div
                          key={`ind-row-${ind.nome}-${indIdx}`}
                          className="pt-3 first:pt-0 group hover:bg-[#0B142C]/80 p-2.5 rounded-xl transition-all"
                        >
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                            {/* Indicator Title & Status */}
                            <div className="space-y-1 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h5 className="text-xs sm:text-sm font-bold text-slate-200 group-hover:text-sky-300 transition-colors">
                                  {ind.nome}
                                </h5>
                                {hasActivity ? (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                                    {ind.lancamentosTotal} registros
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-medium bg-[#111C3A] text-slate-500">
                                    Sem lançamentos
                                  </span>
                                )}
                              </div>

                              {/* Visual Distribution Ratio Bar */}
                              {hasActivity && (
                                <div className="space-y-1 max-w-md pt-1">
                                  <div className="w-full bg-[#111C3A] h-2 rounded-full overflow-hidden flex">
                                    {percSesc > 0 && (
                                      <div
                                        style={{ width: `${percSesc}%` }}
                                        className="bg-blue-500 h-full transition-all"
                                        title={`Sesc: ${ind.volumeSesc} (${percSesc.toFixed(0)}%)`}
                                      />
                                    )}
                                    {percSenac > 0 && (
                                      <div
                                        style={{ width: `${percSenac}%` }}
                                        className="bg-orange-500 h-full transition-all"
                                        title={`Senac: ${ind.volumeSenac} (${percSenac.toFixed(0)}%)`}
                                      />
                                    )}
                                    {percMisto > 0 && (
                                      <div
                                        style={{ width: `${percMisto}%` }}
                                        className="bg-purple-500 h-full transition-all"
                                        title={`Sesc/Senac: ${ind.volumeMisto} (${percMisto.toFixed(0)}%)`}
                                      />
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Institutional Metric Boxes */}
                            <div className="flex items-center flex-wrap gap-2 text-xs">
                              {/* Sesc Box */}
                              <div className={`p-2 rounded-xl border text-center min-w-[75px] ${ind.volumeSesc > 0 ? 'bg-blue-950/40 border-blue-500/30 text-blue-200' : 'bg-[#0B142C] border-[#1E2D5A] text-slate-500'}`}>
                                <span className="text-[9px] uppercase tracking-wider font-bold block text-blue-400">
                                  Sesc
                                </span>
                                <span className="font-mono font-bold text-xs sm:text-sm block">
                                  {ind.volumeSesc.toLocaleString('pt-BR')}
                                </span>
                              </div>

                              {/* Senac Box */}
                              <div className={`p-2 rounded-xl border text-center min-w-[75px] ${ind.volumeSenac > 0 ? 'bg-orange-950/40 border-orange-500/30 text-orange-200' : 'bg-[#0B142C] border-[#1E2D5A] text-slate-500'}`}>
                                <span className="text-[9px] uppercase tracking-wider font-bold block text-orange-400">
                                  Senac
                                </span>
                                <span className="font-mono font-bold text-xs sm:text-sm block">
                                  {ind.volumeSenac.toLocaleString('pt-BR')}
                                </span>
                              </div>

                              {/* Sesc/Senac Box */}
                              <div className={`p-2 rounded-xl border text-center min-w-[75px] ${ind.volumeMisto > 0 ? 'bg-purple-950/40 border-purple-500/30 text-purple-200' : 'bg-[#0B142C] border-[#1E2D5A] text-slate-500'}`}>
                                <span className="text-[9px] uppercase tracking-wider font-bold block text-purple-400">
                                  Misto
                                </span>
                                <span className="font-mono font-bold text-xs sm:text-sm block">
                                  {ind.volumeMisto.toLocaleString('pt-BR')}
                                </span>
                              </div>

                              {/* Total Indicator Box */}
                              <div className="p-2 rounded-xl bg-[#15254A] border border-sky-500/30 text-white text-center min-w-[85px] shadow-2xs">
                                <span className="text-[9px] uppercase tracking-wider font-bold block text-sky-400">
                                  Total
                                </span>
                                <span className="font-mono font-bold text-xs sm:text-sm block text-white">
                                  {ind.volumeTotal.toLocaleString('pt-BR')}
                                </span>
                              </div>

                              {/* Details Toggle Button */}
                              <button
                                type="button"
                                onClick={() => setExpandedIndicator(isDetailOpen ? null : ind.nome)}
                                className={`p-2 rounded-xl border transition-all cursor-pointer ${
                                  isDetailOpen
                                    ? 'bg-sky-600 text-white border-sky-500'
                                    : 'bg-[#0B142C] text-slate-400 border-[#1E2D5A] hover:bg-[#111C3A] hover:text-white'
                                }`}
                                title="Ver detalhes de unidades e colaboradores deste indicador"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Expanded Indicator Detailed breakdown */}
                          {isDetailOpen && (
                            <div className="mt-3 p-4 rounded-xl bg-[#0B142C] border border-[#1E2D5A] space-y-3 text-xs animate-fadeIn">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Top Units for this Indicator */}
                                <div>
                                  <h6 className="font-bold text-slate-200 flex items-center gap-1.5 mb-2">
                                    <MapPin className="w-3.5 h-3.5 text-sky-400" />
                                    Unidades onde ocorreu este indicador:
                                  </h6>
                                  {ind.unidadesSesc.size === 0 && ind.unidadesSenac.size === 0 && ind.unidadesMisto.size === 0 ? (
                                    <p className="text-slate-500 italic">Nenhum lançamento no período.</p>
                                  ) : (
                                    <ul className="space-y-1 max-h-36 overflow-y-auto pr-1">
                                      {Array.from(ind.unidadesSesc.entries()).map(([un, qtd]) => (
                                        <li key={`sesc-${un}`} className="flex justify-between items-center text-[11px] p-1.5 rounded bg-blue-950/40 border border-blue-500/20 text-blue-200">
                                          <span>🔵 {un}</span>
                                          <strong className="font-mono text-blue-300">{qtd} un</strong>
                                        </li>
                                      ))}
                                      {Array.from(ind.unidadesSenac.entries()).map(([un, qtd]) => (
                                        <li key={`senac-${un}`} className="flex justify-between items-center text-[11px] p-1.5 rounded bg-orange-950/40 border border-orange-500/20 text-orange-200">
                                          <span>🟠 {un}</span>
                                          <strong className="font-mono text-orange-300">{qtd} un</strong>
                                        </li>
                                      ))}
                                      {Array.from(ind.unidadesMisto.entries()).map(([un, qtd]) => (
                                        <li key={`misto-${un}`} className="flex justify-between items-center text-[11px] p-1.5 rounded bg-purple-950/40 border border-purple-500/20 text-purple-200">
                                          <span>🟣 {un}</span>
                                          <strong className="font-mono text-purple-300">{qtd} un</strong>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>

                                {/* Top Collaborators for this Indicator */}
                                <div>
                                  <h6 className="font-bold text-slate-200 flex items-center gap-1.5 mb-2">
                                    <Users className="w-3.5 h-3.5 text-indigo-400" />
                                    Colaboradores responsáveis:
                                  </h6>
                                  {ind.colaboradoresMap.size === 0 ? (
                                    <p className="text-slate-500 italic">Nenhum colaborador registrou ainda.</p>
                                  ) : (
                                    <ul className="space-y-1 max-h-36 overflow-y-auto pr-1">
                                      {Array.from(ind.colaboradoresMap.entries())
                                        .sort((a, b) => b[1] - a[1])
                                        .map(([colab, qtd], cIdx) => (
                                          <li key={`colab-item-${colab}-${cIdx}`} className="flex justify-between items-center text-[11px] p-1.5 rounded bg-[#111C3A] border border-[#1E2D5A] text-slate-200">
                                            <span className="font-medium text-white">{colab}</span>
                                            <strong className="font-mono text-sky-400">{qtd} un</strong>
                                          </li>
                                        ))}
                                    </ul>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* MATRIX TABULAR COMPARATIVE VIEW */
        <div className="dark-card glow-card p-5 rounded-2xl space-y-4" id="casa-matrix-table-view">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Matriz Comparativa de Todos os Indicadores (Sesc x Senac x Integrado)
              </h3>
              <p className="text-xs text-slate-400">
                Tabela de auditoria cruzada com volume e percentual de participação
              </p>
            </div>

            <button
              onClick={handleExportCasaExcel}
              className="py-1.5 px-3 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-all cursor-pointer flex items-center gap-1.5 self-start sm:self-auto shadow-2xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar Esta Tabela (.xlsx)</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#1E2D5A] bg-[#070D1E]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#0B142C] text-slate-300 font-bold border-b border-[#1E2D5A] sticky top-0">
                <tr>
                  <th
                    onClick={() => {
                      if (sortField === 'nome') setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                      else { setSortField('nome'); setSortOrder('asc'); }
                    }}
                    className="p-3 cursor-pointer hover:bg-[#111C3A] select-none whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      <span>Indicador</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="p-3 whitespace-nowrap">Grupo</th>
                  <th
                    onClick={() => {
                      if (sortField === 'volumeSesc') setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                      else { setSortField('volumeSesc'); setSortOrder('desc'); }
                    }}
                    className="p-3 text-right cursor-pointer hover:bg-[#111C3A] select-none text-blue-400 whitespace-nowrap"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Volume Sesc</span>
                      <ArrowUpDown className="w-3 h-3 text-blue-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => {
                      if (sortField === 'volumeSenac') setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                      else { setSortField('volumeSenac'); setSortOrder('desc'); }
                    }}
                    className="p-3 text-right cursor-pointer hover:bg-[#111C3A] select-none text-orange-400 whitespace-nowrap"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Volume Senac</span>
                      <ArrowUpDown className="w-3 h-3 text-orange-400" />
                    </div>
                  </th>
                  <th className="p-3 text-right text-purple-400 whitespace-nowrap">
                    Sesc/Senac (Misto)
                  </th>
                  <th
                    onClick={() => {
                      if (sortField === 'volumeTotal') setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                      else { setSortField('volumeTotal'); setSortOrder('desc'); }
                    }}
                    className="p-3 text-right cursor-pointer hover:bg-[#111C3A] select-none font-black text-white whitespace-nowrap"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Volume Total</span>
                      <ArrowUpDown className="w-3 h-3 text-sky-400" />
                    </div>
                  </th>
                  <th className="p-3 text-right whitespace-nowrap text-slate-400">% Part. Geral</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#15254A] bg-[#070D1E]">
                {matrixIndicadores.map((row, idx) => {
                  const partGeral = totalVolumeGeral > 0 ? ((row.volumeTotal / totalVolumeGeral) * 100).toFixed(1) : '0.0';
                  return (
                    <tr key={idx} className="hover:bg-[#0B142C] transition-colors">
                      <td className="p-3 font-semibold text-slate-200 whitespace-nowrap">
                        {row.nome}
                      </td>
                      <td className="p-3 text-slate-400 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-[#111C3A] border border-[#1E2D5A] text-[11px] font-medium text-slate-300">
                          {row.grupo}
                        </span>
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-blue-300">
                        {row.volumeSesc > 0 ? row.volumeSesc.toLocaleString('pt-BR') : '-'}
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-orange-300">
                        {row.volumeSenac > 0 ? row.volumeSenac.toLocaleString('pt-BR') : '-'}
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-purple-300">
                        {row.volumeMisto > 0 ? row.volumeMisto.toLocaleString('pt-BR') : '-'}
                      </td>
                      <td className="p-3 text-right font-mono font-black text-sky-300 bg-[#0B142C]">
                        {row.volumeTotal.toLocaleString('pt-BR')}
                      </td>
                      <td className="p-3 text-right font-mono text-slate-400 text-[11px]">
                        {partGeral}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. BOTTOM ROW: COLLABORATOR RANKING & INSTITUTION SUMMARY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="casa-ranking-footer">
        {/* Collaborators Ranking in this Casa (7 cols) */}
        <div className="lg:col-span-7 dark-card glow-card p-5 rounded-2xl">
          <h3 className="font-display text-sm font-bold text-white flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-indigo-400" />
            Ranking de Produtividade dos Colaboradores ({selectedCasa === 'all' ? 'Consolidado' : selectedCasa})
          </h3>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {rankingColaboradores.length > 0 ? (
              rankingColaboradores.map((colab, idx) => (
                <div key={`rank-colab-${colab.nome}-${idx}`} className="p-2.5 rounded-xl bg-[#0B142C] border border-[#1E2D5A] space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 font-bold text-[10px] flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-white">{colab.nome}</span>
                      <span className="text-[10px] text-slate-400 font-medium">({colab.funcao})</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="text-[11px] text-slate-400">{colab.lancamentos} lançamentos</span>
                      <strong className="text-sky-300 font-bold">{colab.total.toLocaleString('pt-BR')} itens</strong>
                    </div>
                  </div>
                  <div className="w-full bg-[#15254A] h-1.5 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${colab.percent}%` }}
                      className="bg-sky-500 h-full rounded-full transition-all"
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 italic py-4 text-center">Nenhum lançamento no período filtrado.</p>
            )}
          </div>
        </div>

        {/* Units Breakdown for this Casa (5 cols) */}
        <div className="lg:col-span-5 dark-card glow-card p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <h3 className="font-display text-sm font-bold text-white flex items-center gap-2 mb-3">
              <MapPin className="w-4 h-4 text-emerald-400" />
              Top Unidades com Maior Volume ({selectedCasa === 'all' ? 'Consolidado' : selectedCasa})
            </h3>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {topUnitsData.length > 0 ? (
                topUnitsData.map((unit, idx) => (
                  <div key={`top-unit-${unit.fullName}-${idx}`} className="flex items-center justify-between p-2 rounded-lg bg-[#0B142C] border border-[#1E2D5A] text-xs">
                    <span className="font-medium text-slate-200 truncate max-w-[200px]" title={unit.fullName}>
                      {idx + 1}. {unit.fullName}
                    </span>
                    <strong className="font-mono text-emerald-400 font-bold shrink-0">
                      {unit.value.toLocaleString('pt-BR')}
                    </strong>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 italic py-4 text-center">Sem unidades ativas no filtro.</p>
              )}
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-[#1E2D5A] flex items-center justify-between text-[11px] text-slate-400">
            <span>Total de Unidades Ativas: <strong className="text-white">{currentCasaStats.unidadesCount}</strong></span>
            <span className="font-bold text-sky-400 hover:text-sky-300 cursor-pointer" onClick={() => setSelectedCasa('all')}>
              Ver todas as casas
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
