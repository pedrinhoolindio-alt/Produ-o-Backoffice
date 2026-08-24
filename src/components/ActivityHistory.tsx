/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  History, 
  Search, 
  Trash2, 
  Download, 
  Calendar, 
  Building, 
  CheckCircle2,
  X,
  SlidersHorizontal,
  FileSpreadsheet,
  UploadCloud
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Demanda, Sistema } from '../types';
import { UNIDADES } from '../data';

interface ActivityHistoryProps {
  demandas: Demanda[];
  onDeleteDemanda: (id: number) => void;
  onClearAll: () => void;
  onOpenImportModal: () => void;
}

export function ActivityHistory({ demandas, onDeleteDemanda, onClearAll, onOpenImportModal }: ActivityHistoryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSistema, setFilterSistema] = useState<Sistema | 'all'>('all');
  const [filterUnidade, setFilterUnidade] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'qty-desc' | 'colaborador'>('date-desc');
  const [showConfirmClear, setShowConfirmClear] = useState(false);

  // Filtered and Sorted list
  const filteredDemandas = demandas
    .filter((d) => {
      // Search term
      const matchesSearch = 
        d.colaboradorNome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.indicador.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.grupo.toLowerCase().includes(searchTerm.toLowerCase());
      
      // Sistema
      const matchesSistema = filterSistema === 'all' || d.sistema === filterSistema;

      // Unit
      const matchesUnidade = filterUnidade === 'all' || d.unidade === filterUnidade;

      return matchesSearch && matchesSistema && matchesUnidade;
    })
    .sort((a, b) => {
      if (sortBy === 'date-desc') {
        return new Date(b.dataRegistro).getTime() - new Date(a.dataRegistro).getTime();
      }
      if (sortBy === 'date-asc') {
        return new Date(a.dataRegistro).getTime() - new Date(b.dataRegistro).getTime();
      }
      if (sortBy === 'qty-desc') {
        return b.quantidade - a.quantidade;
      }
      if (sortBy === 'colaborador') {
        return a.colaboradorNome.localeCompare(b.colaboradorNome);
      }
      return 0;
    });

  // Action: Export to native Microsoft Excel (.xlsx)
  const handleExportExcel = () => {
    if (filteredDemandas.length === 0) return;

    // 1. Main Data Sheet
    const mainData = filteredDemandas.map((d) => ({
      'ID': d.id,
      'Data de Registro': formatarData(d.dataRegistro),
      'Colaborador': d.colaboradorNome,
      'Função': d.funcao,
      'Sistema': d.sistema,
      'Unidade': d.unidade,
      'Grupo': d.grupo,
      'Indicador': d.indicador,
      'Quantidade': d.quantidade,
      'Observação': d.observacao || '',
    }));

    const wsMain = XLSX.utils.json_to_sheet(mainData);
    wsMain['!cols'] = [
      { wch: 8 },   // ID
      { wch: 18 },  // Data
      { wch: 22 },  // Colaborador
      { wch: 22 },  // Função
      { wch: 12 },  // Sistema
      { wch: 24 },  // Unidade
      { wch: 30 },  // Grupo
      { wch: 32 },  // Indicador
      { wch: 12 },  // Quantidade
      { wch: 30 },  // Observação
    ];

    // 2. Summary by Unit
    const unidadeSummary: Record<string, { Sesc: number; Senac: number; 'Sesc/Senac': number; Total: number }> = {};
    filteredDemandas.forEach((d) => {
      if (!unidadeSummary[d.unidade]) {
        unidadeSummary[d.unidade] = { Sesc: 0, Senac: 0, 'Sesc/Senac': 0, Total: 0 };
      }
      if (d.sistema === 'Sesc') unidadeSummary[d.unidade].Sesc += d.quantidade;
      if (d.sistema === 'Senac') unidadeSummary[d.unidade].Senac += d.quantidade;
      if (d.sistema === 'Sesc/Senac') unidadeSummary[d.unidade]['Sesc/Senac'] += d.quantidade;
      unidadeSummary[d.unidade].Total += d.quantidade;
    });

    const summaryData = Object.entries(unidadeSummary).map(([unidade, vals]) => ({
      'Unidade': unidade,
      'Total Sesc': vals.Sesc,
      'Total Senac': vals.Senac,
      'Total Sesc/Senac': vals['Sesc/Senac'],
      'Total Geral': vals.Total,
    }));

    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    wsSummary['!cols'] = [
      { wch: 25 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
    ];

    // 3. Summary by Colaborador
    const colabSummary: Record<string, number> = {};
    filteredDemandas.forEach((d) => {
      colabSummary[d.colaboradorNome] = (colabSummary[d.colaboradorNome] || 0) + d.quantidade;
    });

    const colabData = Object.entries(colabSummary).map(([nome, total]) => ({
      'Colaborador': nome,
      'Total de Entregas': total,
    }));

    const wsColab = XLSX.utils.json_to_sheet(colabData);
    wsColab['!cols'] = [
      { wch: 25 },
      { wch: 20 },
    ];

    // Create Workbook and Append Sheets
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsMain, 'Lançamentos');
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumo por Unidade');
    XLSX.utils.book_append_sheet(wb, wsColab, 'Resumo por Colaborador');

    const fileName = `produtividade_backoffice_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  // Action: Export to CSV (Spreadsheet friendly)
  const handleExportCSV = () => {
    if (filteredDemandas.length === 0) return;

    // CSV header and rows
    const headers = ['ID', 'Colaborador', 'Funcao', 'Sistema', 'Unidade', 'Grupo', 'Indicador', 'Quantidade', 'Observacao', 'Data de Registro'];
    const rows = filteredDemandas.map((d) => [
      d.id,
      `"${d.colaboradorNome.replace(/"/g, '""')}"`,
      `"${d.funcao.replace(/"/g, '""')}"`,
      d.sistema,
      d.unidade,
      `"${d.grupo.replace(/"/g, '""')}"`,
      `"${d.indicador.replace(/"/g, '""')}"`,
      d.quantidade,
      `"${(d.observacao || '').replace(/"/g, '""')}"`,
      d.dataRegistro,
    ]);

    const csvContent = 
      '\uFEFF' + // UTF-8 BOM for Excel Portuguese encoding compatibility
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `produtividade_backoffice_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper date function
  const formatarData = (isoStr: string) => {
    try {
      const data = new Date(isoStr);
      return data.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <div id="activity-history-card" className="dark-card glow-card p-6">
      {/* Header and export controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <History className="w-5 h-5 text-sky-400 shrink-0" />
            <h2 className="font-display text-lg font-bold text-white">
              Histórico de Lançamentos
            </h2>
          </div>
          <p className="text-xs text-slate-400 font-normal">
            Histórico de auditoria local com filtros incrementais e exportação.
          </p>
        </div>

        {/* Action button controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenImportModal}
            id="btn-open-import-spreadsheet"
            className="py-2 px-3.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 active:scale-95 text-white cursor-pointer transition-all flex items-center gap-2 shadow-xs"
            title="Importar lançamentos a partir de uma planilha Excel (.xlsx, .xls) ou CSV"
          >
            <UploadCloud className="w-4 h-4 text-white" />
            <span>Importar Planilha</span>
          </button>

          {demandas.length > 0 && (
            <>
              <button
                onClick={handleExportExcel}
                id="btn-export-excel"
                className="py-2 px-3.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer active:scale-95 transition-all flex items-center gap-2 shadow-xs"
                title="Exportar pasta de trabalho do Microsoft Excel (.xlsx) com abas e formatação"
              >
                <FileSpreadsheet className="w-4 h-4 text-white" />
                <span>Exportar Excel (.xlsx)</span>
              </button>

              <button
                onClick={handleExportCSV}
                id="btn-export-csv"
                className="py-2 px-3 rounded-xl text-xs font-semibold bg-[#111C3A] text-slate-200 hover:text-white hover:bg-[#16254A] cursor-pointer active:scale-95 transition-all flex items-center gap-1.5 border border-[#1E2D5A]"
                title="Exportar arquivo CSV compatível"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" />
                <span>CSV</span>
              </button>
            </>
          )}

          {demandas.length > 3 && (
            <button
              onClick={() => setShowConfirmClear(true)}
              id="btn-trigger-clean-database"
              className="py-2 px-3 rounded-xl text-xs font-semibold bg-red-950/40 text-red-400 hover:bg-red-900/50 hover:text-red-300 cursor-pointer transition-all border border-red-500/30"
            >
              Limpar Tudo
            </button>
          )}
        </div>
      </div>

      {/* Confirmation modal wrapper block */}
      {showConfirmClear && (
        <div id="confirm-modal-overlay" className="mb-6 p-4 bg-red-950/80 border border-red-500/50 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-red-200 animate-fadeIn">
          <div className="flex items-start gap-2.5">
            <Trash2 className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Deseja apagar TODOS os registros locais?</p>
              <p className="text-xs opacity-90 mt-0.5">Essa ação é definitiva e removerá todo histórico registrado na memória do navegador.</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowConfirmClear(false)}
              className="py-1.5 px-3 rounded-lg text-xs font-bold bg-[#111C3A] text-slate-300 hover:bg-[#16254A] border border-[#1E2D5A] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              onClick={() => {
                onClearAll();
                setShowConfirmClear(false);
              }}
              className="py-1.5 px-3 rounded-lg text-xs font-bold bg-red-600 text-white hover:bg-red-500 cursor-pointer"
            >
              Confirmar Exclusão
            </button>
          </div>
        </div>
      )}

      {/* Filters row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mb-5" id="history-filters-row">
        {/* Search box */}
        <div className="relative" id="filter-field-search">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar colaborador, indicador..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-7 py-2 text-xs rounded-xl border border-[#1E2D5A] bg-[#0B142C] text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] transition-all font-medium"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Sistema filter */}
        <div className="flex items-center gap-1 bg-[#0B142C] border border-[#1E2D5A] rounded-xl p-1" id="filter-field-institution">
          <button
            onClick={() => setFilterSistema('all')}
            className={`flex-1 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
              filterSistema === 'all' 
                ? 'bg-[#15254A] text-sky-300 border border-sky-500/30 shadow-xs' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Todos
          </button>
          <button
            onClick={() => setFilterSistema('Sesc')}
            className={`flex-1 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
              filterSistema === 'Sesc' 
                ? 'bg-sky-600/30 text-sky-300 border border-sky-500/50 shadow-xs' 
                : 'text-sky-400/80 hover:text-sky-300'
            }`}
          >
            Sesc
          </button>
          <button
            onClick={() => setFilterSistema('Senac')}
            className={`flex-1 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
              filterSistema === 'Senac' 
                ? 'bg-orange-600/30 text-orange-300 border border-orange-500/50 shadow-xs' 
                : 'text-orange-400/80 hover:text-orange-300'
            }`}
          >
            Senac
          </button>
          <button
            onClick={() => setFilterSistema('Sesc/Senac')}
            className={`flex-1 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
              filterSistema === 'Sesc/Senac' 
                ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50 shadow-xs' 
                : 'text-indigo-400/80 hover:text-indigo-300'
            }`}
          >
            Ambos
          </button>
        </div>

        {/* Unidade list filter */}
        <div id="filter-field-unit">
          <select
            value={filterUnidade}
            onChange={(e) => setFilterUnidade(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[#1E2D5A] bg-[#0B142C] text-white focus:outline-none focus:border-[#38BDF8] transition-all font-semibold cursor-pointer"
          >
            <option value="all" className="bg-[#0B142C] text-white">Todas as Unidades</option>
            {UNIDADES.map((un, idx) => (
              <option key={`unidade-opt-${un.nome}-${idx}`} value={un.nome} className="bg-[#0B142C] text-white">
                {un.nome}
              </option>
            ))}
          </select>
        </div>

        {/* Sort by */}
        <div id="filter-field-sorting">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[#1E2D5A] bg-[#0B142C] text-white focus:outline-none focus:border-[#38BDF8] transition-all font-semibold cursor-pointer"
          >
            <option value="date-desc" className="bg-[#0B142C] text-white">Data (Mais Recentes)</option>
            <option value="date-asc" className="bg-[#0B142C] text-white">Data (Mais Antigos)</option>
            <option value="qty-desc" className="bg-[#0B142C] text-white">Quantidade (Maior Prod.)</option>
            <option value="colaborador" className="bg-[#0B142C] text-white">Ordem Alfabética</option>
          </select>
        </div>
      </div>

      {/* History table view */}
      {filteredDemandas.length === 0 ? (
        <div id="empty-history-state" className="text-center py-12 border border-dashed border-[#1E2D5A] bg-[#0B142C]/50 rounded-2xl p-6 text-slate-400">
          {demandas.length === 0 ? (
            <div className="flex flex-col items-center">
              <UploadCloud className="w-10 h-10 mb-2.5 text-sky-400 stroke-1" />
              <p className="text-sm font-bold text-white">Nenhum lançamento registrado no momento</p>
              <p className="text-xs text-slate-400 mt-1 max-w-md">
                Você pode registrar novas atividades pelo formulário ou subir uma planilha Excel (.xlsx, .xls) / CSV com seus dados.
              </p>
              <button
                onClick={onOpenImportModal}
                className="mt-4 py-2 px-4 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer transition-all flex items-center gap-2 shadow-xs"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Importar Planilha Agora</span>
              </button>
            </div>
          ) : (
            <>
              <SlidersHorizontal className="w-9 h-9 mx-auto mb-2 opacity-50 text-slate-400 stroke-1" />
              <p className="text-sm font-semibold text-slate-200">Nenhum lançamento corresponde aos filtros</p>
              <p className="text-xs text-slate-500 mt-1">Experimente alterar as palavras de busca ou selecionar "Todos" no Sistema.</p>
            </>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#1E2D5A]" id="table-scroll-wrapper">
          <table className="w-full border-collapse text-left text-sm text-slate-200 min-w-[760px]">
            <thead>
              <tr className="bg-[#0B142C] border-b border-[#1E2D5A]">
                <th scope="col" className="px-4 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Colaborador
                </th>
                <th scope="col" className="px-4 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Sistema / Unidade
                </th>
                <th scope="col" className="px-4 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Grupo
                </th>
                <th scope="col" className="px-4 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Indicador
                </th>
                <th scope="col" className="px-4 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">
                  Qtd
                </th>
                <th scope="col" className="px-4 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#15254A] bg-[#070D1E]">
              {filteredDemandas.map((demanda, index) => {
                const isSesc = demanda.sistema === 'Sesc';
                const isSenac = demanda.sistema === 'Senac';
                return (
                  <tr 
                    key={`demanda-row-${demanda.id}-${index}`} 
                    id={`row-demand-${demanda.id}`}
                    className="hover:bg-[#111C3A]/60 transition-colors duration-150"
                  >
                    {/* Collaborator */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-[#111C3A] flex items-center justify-center text-[11px] font-bold text-sky-300 border border-[#1E2D5A]">
                          {demanda.colaboradorNome.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-white text-xs">
                            {demanda.colaboradorNome}
                          </p>
                          <p className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-500" />
                            {formatarData(demanda.dataRegistro)}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Badge and Unit */}
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1 items-start">
                        <span 
                          className={`px-2 py-0.5 text-[9px] font-bold rounded-md flex items-center gap-1 ${
                            isSesc 
                              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30' 
                              : isSenac
                                ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                                : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                          }`}
                        >
                          <Building className="w-2.5 h-2.5" />
                          {demanda.sistema}
                        </span>
                        <span className="text-xs font-semibold text-slate-300">
                          {demanda.unidade}
                        </span>
                      </div>
                    </td>

                    {/* Grupo */}
                    <td className="px-4 py-3">
                      <span className="text-xs text-slate-300 line-clamp-1 max-w-[180px] font-medium" title={demanda.grupo}>
                        {demanda.grupo}
                      </span>
                    </td>

                    {/* Indicator description */}
                    <td className="px-4 py-3">
                      <div className="flex items-start gap-1.5 max-w-[200px]">
                        <CheckCircle2 className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                          isSesc ? 'text-sky-400' : isSenac ? 'text-orange-400' : 'text-indigo-400'
                        }`} />
                        <span className="text-xs font-semibold text-slate-200 line-clamp-2 leading-relaxed">
                          {demanda.indicador}
                        </span>
                      </div>
                    </td>

                    {/* Product Quantity */}
                    <td className="px-4 py-3 text-right font-mono font-bold text-sky-300">
                      {demanda.quantidade.toLocaleString('pt-BR')}
                    </td>

                    {/* Delete action */}
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => onDeleteDemanda(demanda.id)}
                        id={`btn-delete-demand-${demanda.id}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer transition-all inline-flex items-center justify-center"
                        title="Remover este registro"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Item count statistics bottom */}
      <div id="history-statistics-footer" className="mt-4 flex items-center justify-between text-xs text-slate-400">
        <p className="font-medium">
          Mostrando <span className="font-bold text-white">{filteredDemandas.length}</span> de <span className="font-bold text-white">{demandas.length}</span> registros totais.
        </p>
        <p className="text-[10px] italic text-slate-500">
          Armazenamento local persistido em LocalStorage.
        </p>
      </div>
    </div>
  );
}
