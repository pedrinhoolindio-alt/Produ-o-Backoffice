/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  Award,
  BookOpen,
  UploadCloud,
  CheckCircle2,
  Menu,
  Building2,
  LayoutDashboard,
  History,
  Sliders,
  Download,
  Sparkles,
  Search,
  Bell,
  ChevronDown,
  Globe,
  Users,
  Settings,
  BarChart3,
  ClipboardList
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Demanda, Colaborador, Unidade, Indicador, Sistema } from './types';
import { DADOS_INICIAIS, UNIDADES, GRUPOS, INDICADORES, COLABORADORES, SISTEMAS } from './data';
import { KPICards } from './components/KPICards';
import { ActivityForm } from './components/ActivityForm';
import { RegistrationPanel } from './components/RegistrationPanel';
import { DashboardCharts } from './components/DashboardCharts';
import { ActivityHistory } from './components/ActivityHistory';
import { ImportSpreadsheetModal } from './components/ImportSpreadsheetModal';
import { Sidebar, NavigationTab } from './components/Sidebar';
import { CasaDashboard } from './components/CasaDashboard';
import { sincronizarLancamentoComExcel, buscarLancamentosDoExcel } from './services/powerAutomate';

// Helper to ensure all Demanda records have unique numeric IDs
function ensureUniqueDemandaIds(items: Demanda[]): Demanda[] {
  const seen = new Set<number>();
  let nextUniqueId = Date.now();
  return items.map((item, idx) => {
    let id = item.id;
    if (!id || typeof id !== 'number' || seen.has(id)) {
      id = nextUniqueId + idx + 1;
    }
    seen.add(id);
    return { ...item, id };
  });
}

export default function App() {
  const [demandas, setDemandas] = useState<Demanda[]>([]);
  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [grupos, setGrupos] = useState<string[]>([]);
  const [indicadores, setIndicadores] = useState<Indicador[]>([]);
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importNotification, setImportNotification] = useState<{ message: string; count: number } | null>(null);

  // Sidebar & Navigation states
  const [currentTab, setCurrentTab] = useState<NavigationTab>('overview');
  const [selectedCasaFilter, setSelectedCasaFilter] = useState<Sistema | 'all'>('all');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // 1. Initial State Load
  useEffect(() => {
    const savedData = localStorage.getItem('demandas_backoffice_v2');
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);
        if (Array.isArray(parsed)) {
          const sanitized = ensureUniqueDemandaIds(parsed);
          setDemandas(sanitized);
          localStorage.setItem('demandas_backoffice_v2', JSON.stringify(sanitized));
        } else {
          setDemandas(DADOS_INICIAIS);
        }
      } catch (e) {
        setDemandas(DADOS_INICIAIS);
      }
    } else {
      localStorage.setItem('demandas_backoffice_v2', JSON.stringify(DADOS_INICIAIS));
      setDemandas(DADOS_INICIAIS);
    }

    const savedUnits = localStorage.getItem('unidades_backoffice_v2');
    if (savedUnits) {
      try {
        setUnidades(JSON.parse(savedUnits));
      } catch (e) {
        setUnidades(UNIDADES);
      }
    } else {
      localStorage.setItem('unidades_backoffice_v2', JSON.stringify(UNIDADES));
      setUnidades(UNIDADES);
    }

    const savedGrupos = localStorage.getItem('grupos_backoffice_v2');
    if (savedGrupos) {
      try {
        setGrupos(JSON.parse(savedGrupos));
      } catch (e) {
        setGrupos(GRUPOS);
      }
    } else {
      localStorage.setItem('grupos_backoffice_v2', JSON.stringify(GRUPOS));
      setGrupos(GRUPOS);
    }

    const savedIndicadores = localStorage.getItem('indicadores_backoffice_v2');
    if (savedIndicadores) {
      try {
        setIndicadores(JSON.parse(savedIndicadores));
      } catch (e) {
        setIndicadores(INDICADORES);
      }
    } else {
      localStorage.setItem('indicadores_backoffice_v2', JSON.stringify(INDICADORES));
      setIndicadores(INDICADORES);
    }

    const savedColaboradores = localStorage.getItem('colaboradores_backoffice_v2');
    if (savedColaboradores) {
      try {
        setColaboradores(JSON.parse(savedColaboradores));
      } catch (e) {
        setColaboradores(COLABORADORES);
      }
    } else {
      localStorage.setItem('colaboradores_backoffice_v2', JSON.stringify(COLABORADORES));
      setColaboradores(COLABORADORES);
    }

    // Busca dados remotos da planilha via Power Automate (se configurado)
    buscarLancamentosDoExcel().then((remotos) => {
      if (remotos && remotos.length > 0) {
        const sanitized = ensureUniqueDemandaIds(remotos);
        setDemandas(sanitized);
        localStorage.setItem('demandas_backoffice_v2', JSON.stringify(sanitized));
      }
    });
  }, []);

  // 2. Real-time Digital Clock Ticker
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // 3. Add demand logic with temporary loader
  const handleAddDemanda = (novaDemandaInfo: Omit<Demanda, 'id' | 'dataRegistro'>) => {
    setLoading(true);
    
    // Simulate slight network connection/database lag for feedback
    setTimeout(() => {
      const uniqueId = Number(`${Date.now()}${Math.floor(100 + Math.random() * 900)}`);
      const nova: Demanda = {
        ...novaDemandaInfo,
        id: uniqueId,
        dataRegistro: new Date().toISOString(),
      };
      
      const novaLista = [nova, ...demandas];
      const sanitized = ensureUniqueDemandaIds(novaLista);
      setDemandas(sanitized);
      localStorage.setItem('demandas_backoffice_v2', JSON.stringify(sanitized));
      setLoading(false);
      sincronizarLancamentoComExcel(nova);
    }, 450);
  };

  // 3b. Dynamic registry controllers
  const handleAddUnidade = (nome: string, sistema: 'Sesc' | 'Senac' | 'Ambos') => {
    const lista = [...unidades, { nome, sistema }];
    setUnidades(lista);
    localStorage.setItem('unidades_backoffice_v2', JSON.stringify(lista));
  };

  const handleDeleteUnidade = (nome: string) => {
    const lista = unidades.filter(un => un.nome !== nome);
    setUnidades(lista);
    localStorage.setItem('unidades_backoffice_v2', JSON.stringify(lista));
  };

  const handleAddColaborador = (nome: string, funcao: string) => {
    const lista = [...colaboradores, { nome, funcao }];
    setColaboradores(lista);
    localStorage.setItem('colaboradores_backoffice_v2', JSON.stringify(lista));
  };

  const handleDeleteColaborador = (nome: string) => {
    const lista = colaboradores.filter(c => c.nome !== nome);
    setColaboradores(lista);
    localStorage.setItem('colaboradores_backoffice_v2', JSON.stringify(lista));
  };

  const handleAddGrupo = (nome: string) => {
    const lista = [...grupos, nome];
    setGrupos(lista);
    localStorage.setItem('grupos_backoffice_v2', JSON.stringify(lista));
  };

  const handleDeleteGrupo = (nome: string) => {
    const lista = grupos.filter(g => g !== nome);
    setGrupos(lista);
    localStorage.setItem('grupos_backoffice_v2', JSON.stringify(lista));
    // Remove também os indicadores órfãos deste grupo
    const listaIndicadores = indicadores.filter(i => i.grupo !== nome);
    setIndicadores(listaIndicadores);
    localStorage.setItem('indicadores_backoffice_v2', JSON.stringify(listaIndicadores));
  };

  const handleAddIndicador = (grupo: string, nome: string) => {
    const lista = [...indicadores, { nome, grupo }];
    setIndicadores(lista);
    localStorage.setItem('indicadores_backoffice_v2', JSON.stringify(lista));
  };

  const handleDeleteIndicador = (nome: string) => {
    const lista = indicadores.filter(i => i.nome !== nome);
    setIndicadores(lista);
    localStorage.setItem('indicadores_backoffice_v2', JSON.stringify(lista));
  };

  const handleRestoreDefaults = () => {
    if (confirm('Deseja realmente redefinir unidades, grupos, indicadores e colaboradores ao padrão da planilha?')) {
      setUnidades(UNIDADES);
      localStorage.setItem('unidades_backoffice_v2', JSON.stringify(UNIDADES));
      setGrupos(GRUPOS);
      localStorage.setItem('grupos_backoffice_v2', JSON.stringify(GRUPOS));
      setIndicadores(INDICADORES);
      localStorage.setItem('indicadores_backoffice_v2', JSON.stringify(INDICADORES));
      setColaboradores(COLABORADORES);
      localStorage.setItem('colaboradores_backoffice_v2', JSON.stringify(COLABORADORES));
    }
  };

  // 4. Delete demand record
  const handleDeleteDemanda = (id: number) => {
    const novaLista = demandas.filter(d => d.id !== id);
    setDemandas(novaLista);
    localStorage.setItem('demandas_backoffice_v2', JSON.stringify(novaLista));
  };

  // 5. Clean entire local database
  const handleClearAll = () => {
    setDemandas([]);
    localStorage.removeItem('demandas_backoffice_v2');
  };

  // 5b. Import spreadsheet data handler
  const handleImportSpreadsheetData = (
    novasDemandas: Demanda[],
    modo: 'append' | 'replace',
    novosColabs?: Colaborador[],
    novasUnits?: Unidade[],
    novosGrps?: string[],
    novosInds?: Indicador[]
  ) => {
    let listaFinal: Demanda[];
    if (modo === 'replace') {
      listaFinal = ensureUniqueDemandaIds(novasDemandas);
    } else {
      listaFinal = ensureUniqueDemandaIds([...novasDemandas, ...demandas]);
    }

    setDemandas(listaFinal);
    localStorage.setItem('demandas_backoffice_v2', JSON.stringify(listaFinal));

    if (novosColabs) {
      setColaboradores(novosColabs);
      localStorage.setItem('colaboradores_backoffice_v2', JSON.stringify(novosColabs));
    }
    if (novasUnits) {
      setUnidades(novasUnits);
      localStorage.setItem('unidades_backoffice_v2', JSON.stringify(novasUnits));
    }
    if (novosGrps) {
      setGrupos(novosGrps);
      localStorage.setItem('grupos_backoffice_v2', JSON.stringify(novosGrps));
    }
    if (novosInds) {
      setIndicadores(novosInds);
      localStorage.setItem('indicadores_backoffice_v2', JSON.stringify(novosInds));
    }

    setImportNotification({
      message: modo === 'replace' ? 'Base de dados substituída com sucesso!' : 'Lançamentos adicionados com sucesso!',
      count: novasDemandas.length,
    });

    setTimeout(() => {
      setImportNotification(null);
    }, 5000);
  };

  // 6. Global Excel Full Export
  const handleExportFullExcel = () => {
    const dataToExport = demandas.map((d) => ({
      ID: d.id,
      Data: new Date(d.dataRegistro).toLocaleDateString('pt-BR'),
      Hora: new Date(d.dataRegistro).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      Colaborador: d.colaboradorNome,
      Função: d.funcao,
      Sistema: d.sistema,
      Unidade: d.unidade,
      Grupo: d.grupo,
      Indicador: d.indicador,
      Quantidade: d.quantidade,
      Observação: d.observacao || '',
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    ws['!cols'] = [
      { wch: 15 },
      { wch: 12 },
      { wch: 10 },
      { wch: 25 },
      { wch: 25 },
      { wch: 15 },
      { wch: 30 },
      { wch: 30 },
      { wch: 35 },
      { wch: 12 },
      { wch: 30 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Lancamentos');

    // Add Base Structure Sheets
    const wsColabs = XLSX.utils.json_to_sheet(colaboradores.map(c => ({ 'Nome': c.nome, 'Função': c.funcao })));
    XLSX.utils.book_append_sheet(wb, wsColabs, 'Colaboradores');

    const wsUnits = XLSX.utils.json_to_sheet(unidades.map(u => ({ 'Unidade': u.nome, 'Sistema': u.sistema })));
    XLSX.utils.book_append_sheet(wb, wsUnits, 'Unidades');

    const wsInds = XLSX.utils.json_to_sheet(indicadores.map(i => ({ 'Grupo': i.grupo, 'Indicador': i.nome })));
    XLSX.utils.book_append_sheet(wb, wsInds, 'Indicadores');

    const fileName = `backoffice_fecomercio_completo_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  // 7. Analytics for Top Collaborator
  const getTopCollaborator = () => {
    if (demandas.length === 0) return 'Nenhum';
    const counts: Record<string, number> = {};
    demandas.forEach((d) => {
      counts[d.colaboradorNome] = (counts[d.colaboradorNome] || 0) + d.quantidade;
    });
    let topName = 'Nenhum';
    let maxVal = -1;
    Object.entries(counts).forEach(([name, val]) => {
      if (val > maxVal) {
        maxVal = val;
        topName = name;
      }
    });
    return { name: topName, amount: maxVal };
  };

  const topCollaborator = getTopCollaborator();
  const totalGeral = demandas.reduce((sum, d) => sum + d.quantidade, 0);
  const metaMensal = 1500;
  const percentualMeta = Math.min(100, Math.round((totalGeral / metaMensal) * 100));

  return (
    <div className="min-h-screen bg-[#070D1E] text-slate-100 font-sans transition-all selection:bg-sky-500/20" id="app-viewport">
      {/* 1. APP SIDEBAR NAVIGATION */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        selectedCasaFilter={selectedCasaFilter}
        onSelectCasaFilter={(casa) => {
          setSelectedCasaFilter(casa);
          setCurrentTab('casa-dashboard');
        }}
        totalDemandas={demandas.length}
        totalVolume={totalGeral}
        totalColaboradores={colaboradores.length}
        metaMensal={metaMensal}
        onOpenImportModal={() => setIsImportModalOpen(true)}
        onExportExcel={handleExportFullExcel}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* 2. MAIN APPLICATION CONTENT AREA */}
      <div
        className={`transition-all duration-300 ease-in-out flex flex-col min-h-screen ${
          isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        {/* TOP EXECUTIVE APP BAR (Matching Screenshot) */}
        <header className="sticky top-0 z-30 bg-[#091024]/90 backdrop-blur-md border-b border-[#1B2A52] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 shadow-xl">
          {/* Left Title / Branding */}
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#15254A] text-slate-300 hover:text-white hover:bg-[#1E3364] transition-colors cursor-pointer"
              title="Abrir Menu Lateral"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* SESC / SENAC | Painel de Produtividade Title */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 font-display font-extrabold text-sm sm:text-base text-white tracking-wide">
                <span className="text-[#38BDF8]">SESC</span>
                <span className="text-slate-500">/</span>
                <span className="text-[#FB923C]">SENAC</span>
                <span className="text-slate-600 font-normal">|</span>
                <span className="text-slate-200 font-semibold text-xs sm:text-sm">Painel de Produtividade</span>
              </div>
            </div>
          </div>

          {/* Right Controls: Language, Search, Notification, Profile */}
          <div className="flex items-center gap-3">
            {/* Language Selector: PT-BR */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#111C3A] border border-[#1E2D5A] text-slate-300 text-xs font-semibold cursor-pointer hover:bg-[#16254A]">
              <Globe className="w-3.5 h-3.5 text-sky-400" />
              <span>PT-BR</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </div>

            {/* Global Search Input */}
            <div className="relative hidden md:block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-44 lg:w-56 bg-[#111C3A] border border-[#1E2D5A] focus:border-[#38BDF8] rounded-full py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:outline-none transition-colors"
              />
            </div>

            {/* Notification Bell (sem sistema de notificações real ainda — sem contador fixo) */}
            <button 
              className="relative p-2 rounded-lg bg-[#111C3A] border border-[#1E2D5A] text-slate-300 hover:text-white hover:bg-[#16254A] cursor-pointer transition-colors"
              title="Notificações do Sistema"
            >
              <Bell className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Dynamic Import Success Notification Toast */}
        {importNotification && (
          <div className="m-4 sm:m-6 mb-0 p-4 bg-emerald-950/80 border border-emerald-500/50 rounded-2xl flex items-center justify-between gap-3 text-emerald-200 shadow-xl animate-fadeIn">
            <div className="flex items-center gap-3">
              <div className="p-1.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-xs sm:text-sm text-white">{importNotification.message}</p>
                <p className="text-[11px] text-emerald-300">
                  Foram processados <strong className="font-bold text-white">{importNotification.count} lançamentos</strong> com sucesso. Os gráficos e tabelas foram sincronizados.
                </p>
              </div>
            </div>
            <button
              onClick={() => setImportNotification(null)}
              className="text-xs font-bold text-emerald-400 hover:text-emerald-200 underline cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}

        {/* MAIN BODY CANVAS */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 space-y-6 max-w-[1600px] w-full mx-auto">
          {/* TAB 1: VISÃO GERAL (EXACT SCREENSHOT LAYOUT) */}
          {currentTab === 'overview' && (
            <div className="space-y-6 animate-fadeIn">
              {/* Row 1: 4 Executive KPI Cards */}
              <section id="section-executive-kpis">
                <KPICards demandas={demandas} />
              </section>

              {/* Row 2, 3, 4: Monthly Chart, Donut, Unit Bars, Top Courses, Recent Activities, Agenda */}
              <section id="section-executive-charts">
                <DashboardCharts 
                  demandas={demandas} 
                  unidades={unidades}
                  grupos={grupos}
                />
              </section>
            </div>
          )}

          {/* TAB 2: ATIVIDADES (Quick Form + History Table) */}
          {currentTab === 'atividades' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4">
                  <ActivityForm 
                    onAddDemanda={handleAddDemanda} 
                    loading={loading} 
                    colaboradores={colaboradores}
                    sistemas={SISTEMAS}
                    grupos={grupos}
                    indicadores={indicadores}
                  />
                </div>
                <div className="lg:col-span-8">
                  <ActivityHistory 
                    demandas={demandas} 
                    onDeleteDemanda={handleDeleteDemanda} 
                    onClearAll={handleClearAll} 
                    onOpenImportModal={() => setIsImportModalOpen(true)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: RELATÓRIOS (History & Export Tools) */}
          {currentTab === 'relatorios' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="dark-card glow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-sky-400" />
                    Relatórios & Auditoria de Lançamentos
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Consulte, filtre e exporte relatórios consolidados em planilha formatada.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportFullExcel}
                    className="py-2 px-3.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-all cursor-pointer flex items-center gap-1.5 shadow-md"
                  >
                    <Download className="w-4 h-4" />
                    <span>Exportar Excel</span>
                  </button>
                  <button
                    onClick={() => setIsImportModalOpen(true)}
                    className="py-2 px-3.5 rounded-xl text-xs font-bold bg-[#15254A] hover:bg-[#1E3364] text-sky-300 border border-sky-500/30 transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>Importar Planilha</span>
                  </button>
                </div>
              </div>

              <ActivityHistory 
                demandas={demandas} 
                onDeleteDemanda={handleDeleteDemanda} 
                onClearAll={handleClearAll} 
                onOpenImportModal={() => setIsImportModalOpen(true)}
              />
            </div>
          )}

          {/* TAB 4: COLABORADORES */}
          {currentTab === 'colaboradores' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="dark-card glow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                    <Users className="w-5 h-5 text-sky-400" />
                    Quadro de Colaboradores & Produtividade
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Visão de desempenho individual e distribuição de tarefas no Backoffice.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {colaboradores.map((colab) => {
                  const totalFeito = demandas
                    .filter((d) => d.colaboradorNome === colab.nome)
                    .reduce((acc, cur) => acc + cur.quantidade, 0);

                  return (
                    <div key={colab.nome} className="dark-card glow-card p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white font-bold">
                          {colab.nome.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-sm text-white truncate">{colab.nome}</h4>
                          <p className="text-[11px] text-slate-400 truncate">{colab.funcao || 'Operacional'}</p>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-slate-400">Atividades Concluídas:</span>
                        <span className="font-mono font-bold text-sky-400">{totalFeito}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: CURSOS & DASHBOARD POR CASA */}
          {currentTab === 'casa-dashboard' && (
            <div className="space-y-6 animate-fadeIn">
              <CasaDashboard
                demandas={demandas}
                grupos={grupos}
                indicadores={indicadores}
                unidades={unidades}
                colaboradores={colaboradores}
                initialCasaFilter={selectedCasaFilter}
                onCasaFilterChange={(casa) => setSelectedCasaFilter(casa)}
                onOpenImportModal={() => setIsImportModalOpen(true)}
              />
            </div>
          )}

          {/* TAB 6: CONFIGURAÇÕES & ESTRUTURA */}
          {currentTab === 'config' && (
            <div className="space-y-6 animate-fadeIn">
              <RegistrationPanel
                unidades={unidades}
                grupos={grupos}
                indicadores={indicadores}
                colaboradores={colaboradores}
                onAddUnidade={handleAddUnidade}
                onDeleteUnidade={handleDeleteUnidade}
                onAddGrupo={handleAddGrupo}
                onDeleteGrupo={handleDeleteGrupo}
                onAddIndicador={handleAddIndicador}
                onDeleteIndicador={handleDeleteIndicador}
                onAddColaborador={handleAddColaborador}
                onDeleteColaborador={handleDeleteColaborador}
                onRestoreDefaults={handleRestoreDefaults}
                onOpenImportModal={() => setIsImportModalOpen(true)}
              />
            </div>
          )}
        </main>
      </div>

      {/* Spreadsheet Import Modal Component */}
      <ImportSpreadsheetModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportSpreadsheetData}
        colaboradoresExistentes={colaboradores}
        unidadesExistentes={unidades}
        gruposExistentes={grupos}
        indicadoresExistentes={indicadores}
      />
    </div>
  );
}
