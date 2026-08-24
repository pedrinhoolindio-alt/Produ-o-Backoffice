/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  UploadCloud, 
  FileSpreadsheet, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Layers, 
  FileText, 
  Download,
  HelpCircle,
  Sparkles
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Demanda, Sistema, Colaborador, Unidade, Indicador } from '../types';
import { COLABORADORES, INDICADORES, UNIDADES } from '../data';

interface ImportSpreadsheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (
    novasDemandas: Demanda[],
    modo: 'append' | 'replace',
    novosColaboradores?: Colaborador[],
    novasUnidades?: Unidade[],
    novosGrupos?: string[],
    novosIndicadores?: Indicador[]
  ) => void;
  colaboradoresExistentes: Colaborador[];
  unidadesExistentes: Unidade[];
  gruposExistentes: string[];
  indicadoresExistentes: Indicador[];
}

export function ImportSpreadsheetModal({
  isOpen,
  onClose,
  onImport,
  colaboradoresExistentes,
  unidadesExistentes,
  gruposExistentes,
  indicadoresExistentes,
}: ImportSpreadsheetModalProps) {
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string>('');
  const [parsedDemandas, setParsedDemandas] = useState<Demanda[]>([]);
  const [previewStats, setPreviewStats] = useState<{
    totalLinhas: number;
    totalQuantidade: number;
    colaboradoresDetectados: string[];
    unidadesDetectadas: string[];
    gruposDetectados: string[];
    linhasIgnoradas: number;
  } | null>(null);
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [autoSyncStructure, setAutoSyncStructure] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const resetState = () => {
    setFileName('');
    setParsedDemandas([]);
    setPreviewStats(null);
    setErrorMsg('');
    setIsProcessing(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  // Helper to normalize header string for fuzzy matching
  const normalizeKey = (key: string) => {
    return key
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');
  };

  // Same idea, but for comparing NAMES (colaborador/unidade/indicador): keeps word
  // boundaries as a single space instead of collapsing them, so punctuation differences
  // between the sheet and the cadastro (e.g. "Backoffice - Revalidação" vs "Backoffice
  // revalidação") still match.
  const normalizeName = (name: string) => {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  };

  // Helper to parse Excel dates (serial numbers or strings)
  const parseExcelDate = (val: any): string => {
    if (!val) return new Date().toISOString();
    
    // If it's already a JS Date
    if (val instanceof Date && !isNaN(val.getTime())) {
      return val.toISOString();
    }

    // If it's Excel numeric serial date (e.g. 45200)
    if (typeof val === 'number') {
      const parsed = XLSX.SSF.parse_date_code(val);
      if (parsed) {
        const d = new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d, parsed.H || 0, parsed.M || 0, Math.floor(parsed.S || 0)));
        return d.toISOString();
      }
    }

    // If it's a string like "20/08/2026", "20/08/2026 14:30", "2026-08-20"
    if (typeof val === 'string') {
      const trimmed = val.trim();
      // BR format: DD/MM/YYYY
      const brMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/);
      if (brMatch) {
        const day = parseInt(brMatch[1], 10);
        const month = parseInt(brMatch[2], 10) - 1;
        const year = parseInt(brMatch[3], 10);
        const hour = brMatch[4] ? parseInt(brMatch[4], 10) : 0;
        const min = brMatch[5] ? parseInt(brMatch[5], 10) : 0;
        const sec = brMatch[6] ? parseInt(brMatch[6], 10) : 0;
        const d = new Date(year, month, day, hour, min, sec);
        if (!isNaN(d.getTime())) return d.toISOString();
      }

      const standardDate = new Date(trimmed);
      if (!isNaN(standardDate.getTime())) {
        return standardDate.toISOString();
      }
    }

    return new Date().toISOString();
  };

  // Helper to normalize Sistema string
  const parseSistema = (val: any): Sistema => {
    if (!val) return 'Sesc';
    const norm = String(val).toLowerCase().trim();
    if (norm.includes('senac') && norm.includes('sesc')) return 'Sesc/Senac';
    if (norm === 'ambos' || norm === 'ambas' || norm.includes('fecomercio')) return 'Sesc/Senac';
    if (norm.includes('senac')) return 'Senac';
    return 'Sesc';
  };

  // Process File
  const processFile = (file: File) => {
    setErrorMsg('');
    setIsProcessing(true);
    setFileName(file.name);

    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });

        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
          throw new Error('A planilha selecionada está vazia ou sem abas válidas.');
        }

        // Find best sheet: check for 'Lançamentos' or 'Demandas' or 'Dados' or take first
        const bestSheetName = 
          workbook.SheetNames.find(s => ['lancamentos', 'lançamentos', 'demandas', 'dados', 'base'].includes(s.toLowerCase())) ||
          workbook.SheetNames[0];

        const sheet = workbook.Sheets[bestSheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

        if (rawJson.length === 0) {
          throw new Error(`A aba "${bestSheetName}" não contém linhas de dados.`);
        }

        // Map column keys
        const firstRow = rawJson[0];
        const keyMap: Record<string, string> = {};

        Object.keys(firstRow).forEach((origKey) => {
          const norm = normalizeKey(origKey);
          if (norm.includes('colaborador') || norm === 'nome' || norm === 'responsavel' || norm === 'atendente') {
            keyMap.colaborador = origKey;
          } else if (norm.includes('funcao') || norm.includes('cargo')) {
            keyMap.funcao = origKey;
          } else if (norm.includes('sistema') || norm.includes('instituicao') || norm === 'casa') {
            keyMap.sistema = origKey;
          } else if (norm.includes('unidade') || norm.includes('polo') || norm.includes('local')) {
            keyMap.unidade = origKey;
          } else if (norm.includes('grupo') || norm.includes('frente') || norm.includes('pilar') || norm.includes('categoria')) {
            keyMap.grupo = origKey;
          } else if (norm.includes('indicador') || norm.includes('atividade') || norm.includes('demanda') || norm.includes('acao')) {
            keyMap.indicador = origKey;
          } else if (norm.includes('quantidade') || norm === 'qtd' || norm === 'total' || norm === 'volume' || norm === 'entregas') {
            keyMap.quantidade = origKey;
          } else if (norm.includes('observacao') || norm.includes('obs') || norm.includes('detalhe')) {
            keyMap.observacao = origKey;
          } else if (norm.includes('data') || norm.includes('periodo') || norm === 'registro') {
            keyMap.data = origKey;
          }
        });

        // Lookup maps built from the canonical Bases lists (case-insensitive),
        // used to fill Função/Grupo/Unidade whenever the sheet leaves them blank
        // (like the real "Dados" tab, where only Data/Colaborador/Sistema/Unidade/
        // Indicador/Quantidade are typed in and the rest is left for lookup).
        const colabFuncaoMap = new Map(COLABORADORES.map((c) => [normalizeName(c.nome), c]));
        const indicadorGrupoMap = new Map(INDICADORES.map((i) => [normalizeName(i.nome), i]));
        const unidadeMap = new Map(UNIDADES.map((u) => [normalizeName(u.nome), u]));

        // Convert rows to Demanda objects
        const demandasImportadas: Demanda[] = [];
        const colabSet = new Set<string>();
        const unitSet = new Set<string>();
        const grupoSet = new Set<string>();
        let totalQtd = 0;
        let linhasIgnoradas = 0;

        rawJson.forEach((row, index) => {
          // Extract values using keyMap or fallback searches
          const colabCellRaw = keyMap.colaborador ? row[keyMap.colaborador] : (row['Colaborador'] ?? row['Nome'] ?? row['colaborador']);
          const qtdCellRaw = keyMap.quantidade ? row[keyMap.quantidade] : (row['Quantidade'] ?? row['Qtd'] ?? row['quantidade']);

          // Linha-modelo em branco (comum em planilhas com milhares de linhas pré-formatadas,
          // como a aba "Dados" real: só tem um ID numérico e nada mais). Sem Colaborador E sem
          // Quantidade preenchidos, não é um lançamento — pula, em vez de virar um registro fantasma.
          const colabVazio = colabCellRaw === undefined || colabCellRaw === null || String(colabCellRaw).trim() === '';
          const qtdVazia = qtdCellRaw === undefined || qtdCellRaw === null || String(qtdCellRaw).trim() === '';
          if (colabVazio && qtdVazia) {
            linhasIgnoradas += 1;
            return;
          }

          const colabNomeRaw = String(colabCellRaw || 'Não informado').trim();
          const colabMatch = colabFuncaoMap.get(normalizeName(colabNomeRaw));
          const colabNome = colabMatch?.nome || colabNomeRaw;

          const funcaoRaw = String(
            (keyMap.funcao ? row[keyMap.funcao] : row['Função'] || row['Funcao'] || row['funcao']) || ''
          ).trim();
          // Função em branco na planilha (caso comum): busca pelo cadastro do colaborador
          const funcao = funcaoRaw || colabMatch?.funcao || 'Assistente de Atendimento';

          const sistema = parseSistema(keyMap.sistema ? row[keyMap.sistema] : row['Sistema'] || row['sistema']);

          const unidadeRaw = String(
            (keyMap.unidade ? row[keyMap.unidade] : row['Unidade'] || row['unidade']) || 'Sesc Administração'
          ).trim();
          const unidadeMatch = unidadeMap.get(normalizeName(unidadeRaw));
          const unidade = unidadeMatch?.nome || unidadeRaw;

          const indicador0 = String(
            (keyMap.indicador ? row[keyMap.indicador] : row['Indicador'] || row['indicador'] || row['Atividade']) || 'Atendimento Geral'
          ).trim();
          const indicadorMatch = indicadorGrupoMap.get(normalizeName(indicador0));
          const indicador = indicadorMatch?.nome || indicador0;

          const grupoRaw = String(
            (keyMap.grupo ? row[keyMap.grupo] : row['Grupo'] || row['grupo']) || ''
          ).trim();
          // Grupo em branco na planilha (caso comum): busca pelo cadastro do indicador
          const grupo = grupoRaw || indicadorMatch?.grupo || 'Atendimento e Comunicação';

          // Quantity parsing
          const rawQtd = keyMap.quantidade ? row[keyMap.quantidade] : (row['Quantidade'] ?? row['Qtd'] ?? row['quantidade']);
          let parsedQtd = Number(rawQtd);
          if (isNaN(parsedQtd) || parsedQtd <= 0) {
            parsedQtd = 1;
          }

          // Observação
          const observacao = keyMap.observacao ? String(row[keyMap.observacao] || '').trim() : String(row['Observação'] || row['Observacao'] || '').trim();

          // Data
          const rawData = keyMap.data ? row[keyMap.data] : (row['Data de Registro'] ?? row['Data'] ?? row['dataRegistro']);
          const dataRegistro = parseExcelDate(rawData);

          // Unique ID guaranteed per row with high precision and index
          const id = Number(`${Date.now()}${(index + 1).toString().padStart(4, '0')}`);

          demandasImportadas.push({
            id,
            colaboradorNome: colabNome,
            funcao,
            sistema,
            unidade,
            grupo,
            indicador,
            quantidade: parsedQtd,
            observacao: observacao || undefined,
            dataRegistro,
          });

          colabSet.add(colabNome);
          unitSet.add(unidade);
          grupoSet.add(grupo);
          totalQtd += parsedQtd;
        });

        if (demandasImportadas.length === 0) {
          throw new Error('Nenhum registro válido pôde ser extraído da planilha.');
        }

        setParsedDemandas(demandasImportadas);
        setPreviewStats({
          totalLinhas: demandasImportadas.length,
          totalQuantidade: totalQtd,
          colaboradoresDetectados: Array.from(colabSet),
          unidadesDetectadas: Array.from(unitSet),
          gruposDetectados: Array.from(grupoSet),
          linhasIgnoradas,
        });
        setIsProcessing(false);
      } catch (err: any) {
        console.error('Erro ao ler planilha:', err);
        setErrorMsg(err.message || 'Falha ao processar o arquivo. Certifique-se de que é uma planilha Excel (.xlsx, .xls) ou CSV válida.');
        setIsProcessing(false);
      }
    };

    reader.onerror = () => {
      setErrorMsg('Erro de leitura do arquivo no navegador.');
      setIsProcessing(false);
    };

    reader.readAsArrayBuffer(file);
  };

  // Drag & Drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Final Confirmation of Import
  const handleConfirmImport = () => {
    if (parsedDemandas.length === 0) return;

    let novosColabs: Colaborador[] | undefined;
    let novasUnidades: Unidade[] | undefined;
    let novosGrupos: string[] | undefined;
    let novosIndicadores: Indicador[] | undefined;

    if (autoSyncStructure) {
      // 1. Sync Colaboradores
      const existingColabNames = new Set(colaboradoresExistentes.map(c => c.nome.toLowerCase()));
      const addedColabs: Colaborador[] = [];
      parsedDemandas.forEach(d => {
        if (!existingColabNames.has(d.colaboradorNome.toLowerCase())) {
          existingColabNames.add(d.colaboradorNome.toLowerCase());
          addedColabs.push({ nome: d.colaboradorNome, funcao: d.funcao });
        }
      });
      if (addedColabs.length > 0) novosColabs = [...colaboradoresExistentes, ...addedColabs];

      // 2. Sync Unidades
      const existingUnitNames = new Set(unidadesExistentes.map(u => u.nome.toLowerCase()));
      const addedUnits: Unidade[] = [];
      parsedDemandas.forEach(d => {
        if (!existingUnitNames.has(d.unidade.toLowerCase())) {
          existingUnitNames.add(d.unidade.toLowerCase());
          addedUnits.push({ nome: d.unidade, sistema: d.sistema === 'Sesc/Senac' ? 'Ambos' : d.sistema });
        }
      });
      if (addedUnits.length > 0) novasUnidades = [...unidadesExistentes, ...addedUnits];

      // 3. Sync Grupos
      const existingGrupoNames = new Set(gruposExistentes.map(g => g.toLowerCase()));
      const addedGrupos: string[] = [];
      parsedDemandas.forEach(d => {
        if (!existingGrupoNames.has(d.grupo.toLowerCase())) {
          existingGrupoNames.add(d.grupo.toLowerCase());
          addedGrupos.push(d.grupo);
        }
      });
      if (addedGrupos.length > 0) novosGrupos = [...gruposExistentes, ...addedGrupos];

      // 4. Sync Indicadores
      const existingIndNames = new Set(indicadoresExistentes.map(i => i.nome.toLowerCase()));
      const addedInds: Indicador[] = [];
      parsedDemandas.forEach(d => {
        if (!existingIndNames.has(d.indicador.toLowerCase())) {
          existingIndNames.add(d.indicador.toLowerCase());
          addedInds.push({ grupo: d.grupo, nome: d.indicador });
        }
      });
      if (addedInds.length > 0) novosIndicadores = [...indicadoresExistentes, ...addedInds];
    }

    onImport(parsedDemandas, importMode, novosColabs, novasUnidades, novosGrupos, novosIndicadores);
    handleClose();
  };

  // Sample Template Generator (.xlsx)
  const handleDownloadTemplate = () => {
    const templateData = [
      {
        'Colaborador': 'Mara',
        'Função': 'Assistente de Atendimento',
        'Sistema': 'Senac',
        'Unidade': 'Senac Pinacoteca',
        'Grupo': 'Gestão de PDV',
        'Indicador': 'GERPDV - Novos Pontos de Venda',
        'Quantidade': 5,
        'Data de Registro': '2026-08-20',
        'Observação': 'Ajuste de estoque e configuração',
      },
      {
        'Colaborador': 'Patricia',
        'Função': 'Assistente de Atendimento',
        'Sistema': 'Sesc',
        'Unidade': 'Sesc Fortaleza',
        'Grupo': 'Credenciais',
        'Indicador': 'Credenciais Nova',
        'Quantidade': 35,
        'Data de Registro': '2026-08-20',
        'Observação': 'Lote presencial processado',
      },
      {
        'Colaborador': 'Neto',
        'Função': 'Assistente de Atendimento',
        'Sistema': 'Sesc/Senac',
        'Unidade': 'Senac Centro',
        'Grupo': 'Atendimento e Comunicação',
        'Indicador': 'E-mails Respondidos',
        'Quantidade': 9,
        'Data de Registro': '2026-08-20',
        'Observação': 'Fila de suporte geral',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(templateData);
    ws['!cols'] = [
      { wch: 20 },
      { wch: 25 },
      { wch: 12 },
      { wch: 25 },
      { wch: 28 },
      { wch: 32 },
      { wch: 12 },
      { wch: 18 },
      { wch: 30 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Lançamentos');
    XLSX.writeFile(wb, 'modelo_importacao_backoffice.xlsx');
  };

  return (
    <div 
      id="import-spreadsheet-modal-overlay" 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div 
        id="import-spreadsheet-modal-card" 
        className="dark-card glow-card w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] bg-[#070D1E] border border-[#1E2D5A]"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#1E2D5A] flex items-center justify-between bg-[#0B142C]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Importar Planilha de Lançamentos
              </h2>
              <p className="text-xs text-slate-400 font-normal">
                Alimente o sistema com arquivos do Excel (.xlsx, .xls) ou CSV.
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#16254A] transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-slate-200">
          {/* Drag and Drop Zone */}
          {!previewStats ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-3 select-none ${
                dragActive 
                  ? 'border-sky-400 bg-sky-500/10 scale-[0.99]' 
                  : 'border-[#1E2D5A] hover:border-sky-500/50 hover:bg-[#0B142C] bg-[#070D1E]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileInputChange}
                className="hidden"
              />
              
              <div className="w-14 h-14 rounded-2xl bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center justify-center shadow-xs">
                <UploadCloud className="w-7 h-7" />
              </div>

              <div>
                <p className="text-sm font-bold text-white">
                  Arraste e solte sua planilha aqui
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  ou clique para selecionar do seu computador
                </p>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-400 font-medium bg-[#111C3A] border border-[#1E2D5A] px-3 py-1 rounded-full mt-1">
                <span>Formatos suportados:</span>
                <span className="font-semibold text-sky-300">.XLSX, .XLS, .CSV</span>
              </div>
            </div>
          ) : (
            /* File parsed state & statistics preview */
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-950/80 border border-emerald-500/50 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-emerald-200">
                      Arquivo carregado com sucesso!
                    </p>
                    <p className="text-[11px] text-emerald-300 font-medium mt-0.5">
                      {fileName}
                    </p>
                  </div>
                </div>
                <button
                  onClick={resetState}
                  className="text-xs text-emerald-300 hover:text-white font-bold underline cursor-pointer"
                >
                  Trocar arquivo
                </button>
              </div>

              {/* Stat metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-[#0B142C] border border-[#1E2D5A]">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">
                    Total de Linhas
                  </span>
                  <span className="text-xl font-bold font-display text-white mt-1 block">
                    {previewStats.totalLinhas.toLocaleString('pt-BR')}
                  </span>
                  <span className="text-[10px] text-slate-400">lançamentos identificados</span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#0B142C] border border-[#1E2D5A]">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">
                    Quantidade Total
                  </span>
                  <span className="text-xl font-bold font-display text-sky-400 mt-1 block">
                    {previewStats.totalQuantidade.toLocaleString('pt-BR')}
                  </span>
                  <span className="text-[10px] text-slate-400">volume somado</span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#0B142C] border border-[#1E2D5A] col-span-2 sm:col-span-1">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">
                    Colaboradores
                  </span>
                  <span className="text-xl font-bold font-display text-indigo-400 mt-1 block">
                    {previewStats.colaboradoresDetectados.length}
                  </span>
                  <span className="text-[10px] text-slate-400">nomes distintos</span>
                </div>
              </div>

              {previewStats.linhasIgnoradas > 0 && (
                <p className="text-[11px] text-slate-500">
                  {previewStats.linhasIgnoradas.toLocaleString('pt-BR')} linha(s) em branco da planilha foram ignoradas automaticamente (sem colaborador nem quantidade preenchidos).
                </p>
              )}

              {/* Data Table Preview (First 5 rows) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-sky-400" />
                    Pré-visualização dos Lançamentos (primeiras 5 linhas)
                  </h4>
                  <span className="text-[10px] text-slate-400">
                    Mostrando {Math.min(5, parsedDemandas.length)} de {parsedDemandas.length}
                  </span>
                </div>

                <div className="overflow-x-auto rounded-xl border border-[#1E2D5A] max-h-48 text-xs bg-[#070D1E]">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-[#0B142C] text-slate-300 font-bold sticky top-0 border-b border-[#1E2D5A]">
                      <tr>
                        <th className="p-2">Colaborador</th>
                        <th className="p-2">Sistema</th>
                        <th className="p-2">Unidade</th>
                        <th className="p-2">Indicador</th>
                        <th className="p-2 text-right">Qtd</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#15254A] bg-[#070D1E]">
                      {parsedDemandas.slice(0, 5).map((row, idx) => (
                        <tr key={idx} className="hover:bg-[#111C3A]">
                          <td className="p-2 font-medium text-white whitespace-nowrap">{row.colaboradorNome}</td>
                          <td className="p-2 text-slate-300 whitespace-nowrap">{row.sistema}</td>
                          <td className="p-2 text-slate-300 whitespace-nowrap">{row.unidade}</td>
                          <td className="p-2 text-slate-200 max-w-[180px] truncate" title={row.indicador}>{row.indicador}</td>
                          <td className="p-2 text-right font-mono font-bold text-sky-300">{row.quantidade}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Import Mode Selection */}
              <div className="p-4 rounded-xl bg-[#0B142C] border border-[#1E2D5A] space-y-3">
                <label className="text-xs font-bold text-white block">
                  Como deseja aplicar os dados importados?
                </label>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setImportMode('append')}
                    className={`p-3 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                      importMode === 'append'
                        ? 'bg-[#15254A] border-sky-400 ring-2 ring-sky-500/20 shadow-xs'
                        : 'bg-[#111C3A] border-[#1E2D5A] hover:bg-[#16254A] text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-white">
                        Adicionar aos existentes
                      </span>
                      {importMode === 'append' && <CheckCircle2 className="w-4 h-4 text-sky-400" />}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Mantém os lançamentos atuais e adiciona as novas linhas da planilha.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`p-3 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                      importMode === 'replace'
                        ? 'bg-[#15254A] border-amber-400 ring-2 ring-amber-500/20 shadow-xs'
                        : 'bg-[#111C3A] border-[#1E2D5A] hover:bg-[#16254A] text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-white">
                        Substituir base atual
                      </span>
                      {importMode === 'replace' && <CheckCircle2 className="w-4 h-4 text-amber-400" />}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Substitui todos os lançamentos anteriores pelos registros desta planilha.
                    </p>
                  </button>
                </div>

                {/* Auto Sync checkbox */}
                <div className="pt-2 flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="chk-auto-sync"
                    checked={autoSyncStructure}
                    onChange={(e) => setAutoSyncStructure(e.target.checked)}
                    className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 border-[#1E2D5A] bg-[#070D1E] cursor-pointer"
                  />
                  <label htmlFor="chk-auto-sync" className="text-xs text-slate-300 font-medium cursor-pointer select-none">
                    Cadastrar automaticamente novos colaboradores, unidades, grupos e indicadores encontrados
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Error display */}
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-950/80 border border-red-500/50 flex items-start gap-2.5 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Atenção ao importar</p>
                <p className="mt-0.5">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Helper template download & Column tips */}
          <div className="p-3.5 rounded-xl bg-[#0B142C] border border-[#1E2D5A] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-300">
            <div className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">Precisa de um modelo pronto?</p>
                <p className="text-[11px] text-slate-400">
                  Baixe o modelo com cabeçalhos compatíveis: Colaborador, Função, Sistema, Unidade, Grupo, Indicador, Quantidade, Data.
                </p>
              </div>
            </div>
            <button
              onClick={handleDownloadTemplate}
              className="py-1.5 px-3 rounded-lg text-xs font-bold bg-[#111C3A] text-sky-300 hover:bg-[#16254A] hover:text-white border border-[#1E2D5A] transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-2xs"
            >
              <Download className="w-3.5 h-3.5" />
              Baixar Modelo Excel (.xlsx)
            </button>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="px-6 py-4 bg-[#0B142C] border-t border-[#1E2D5A] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-[#16254A] border border-[#1E2D5A] transition-all cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={parsedDemandas.length === 0 || isProcessing}
            onClick={handleConfirmImport}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 active:scale-95 text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2 shadow-xs"
          >
            <UploadCloud className="w-4 h-4" />
            <span>
              {parsedDemandas.length > 0 
                ? `Confirmar Importação (${parsedDemandas.length} registros)` 
                : 'Importar Lançamentos'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
