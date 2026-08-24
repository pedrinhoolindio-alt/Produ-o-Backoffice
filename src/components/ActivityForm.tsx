/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Minus, CheckCircle, AlertCircle, Building2, User, MessageSquare } from 'lucide-react';
import { Demanda, Colaborador, Unidade, Indicador, Sistema } from '../types';
import { getUnidadesPorSistema, getIndicadoresPorGrupo } from '../data';

interface ActivityFormProps {
  onAddDemanda: (demanda: Omit<Demanda, 'id' | 'dataRegistro'>) => void;
  loading: boolean;
  colaboradores: Colaborador[];
  sistemas: Sistema[];
  grupos: string[];
  indicadores: Indicador[];
}

export function ActivityForm({ onAddDemanda, loading, colaboradores, sistemas, grupos, indicadores }: ActivityFormProps) {
  const [colaboradorNome, setColaboradorNome] = useState('');
  const [sistema, setSistema] = useState<Sistema>('Sesc');
  const [unidade, setUnidade] = useState('');
  const [grupoSelecionado, setGrupoSelecionado] = useState<string>('');
  const [indicadorSelecionado, setIndicadorSelecionado] = useState('');
  const [quantidade, setQuantidade] = useState<number>(1);
  const [observacao, setObservacao] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [errorMesssage, setErrorMessage] = useState('');

  // Load and save colaborador name to localStorage for convenience
  useEffect(() => {
    const savedName = localStorage.getItem('colaborador_backoffice_nome');
    if (savedName && colaboradores.some((c) => c.nome === savedName)) {
      setColaboradorNome(savedName);
    } else if (colaboradores.length > 0) {
      setColaboradorNome(colaboradores[0].nome);
    }
  }, [colaboradores]);

  const funcaoAtual = colaboradores.find((c) => c.nome === colaboradorNome)?.funcao || '';

  const handleNameSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newName = e.target.value;
    setColaboradorNome(newName);
    localStorage.setItem('colaborador_backoffice_nome', newName);
  };

  // Reset unit when changing Sistema (a unidade anterior pode não pertencer ao novo sistema)
  const handleSistemaChange = (novoSistema: Sistema) => {
    setSistema(novoSistema);
    setUnidade('');
  };

  // Unidades filtradas pelo Sistema selecionado
  const unidadesFiltradas = useMemo(() => getUnidadesPorSistema(sistema), [sistema]);

  // Indicadores filtrados pelo Grupo selecionado
  const indicadoresFiltrados = useMemo(
    () => (grupoSelecionado ? getIndicadoresPorGrupo(grupoSelecionado) : []),
    [grupoSelecionado]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!colaboradorNome.trim()) {
      setErrorMessage('Por favor, informe seu nome para registro dos indicadores.');
      return;
    }
    if (!unidade) {
      setErrorMessage('Por favor, selecione a Unidade.');
      return;
    }
    if (!grupoSelecionado) {
      setErrorMessage('Por favor, escolha um Grupo.');
      return;
    }
    if (!indicadorSelecionado) {
      setErrorMessage('Por favor, selecione qual Indicador foi executado.');
      return;
    }
    if (quantidade < 1) {
      setErrorMessage('A quantidade produzida deve ser pelo menos 1.');
      return;
    }

    onAddDemanda({
      colaboradorNome,
      funcao: funcaoAtual,
      sistema,
      unidade,
      grupo: grupoSelecionado,
      indicador: indicadorSelecionado,
      quantidade,
      observacao: observacao.trim() || undefined,
    });

    // Reset some fields for the next entries
    setIndicadorSelecionado('');
    setQuantidade(1);
    setObservacao('');
    setShowSuccess(true);

    // Hide success alert after 3 seconds
    setTimeout(() => {
      setShowSuccess(false);
    }, 3500);
  };

  const adjustQty = (amount: number) => {
    setQuantidade(prev => Math.max(1, prev + amount));
  };

  return (
    <div id="activity-registration-card" className="dark-card glow-card p-6 relative overflow-hidden">
      {/* Decorative top border bar based on Sistema selection */}
      <div 
        className={`absolute top-0 left-0 right-0 h-1 transition-colors duration-300 ${
          sistema === 'Sesc' ? 'bg-[#38BDF8]' : sistema === 'Senac' ? 'bg-[#FB923C]' : 'bg-indigo-500'
        }`}
      />

      <div className="flex items-center justify-between mb-5">
        <h2 className="font-display text-base font-bold text-white flex items-center">
          <span className={`w-2.5 h-5 rounded-full mr-2.5 transition-colors duration-350 ${sistema === 'Sesc' ? 'bg-[#38BDF8]' : sistema === 'Senac' ? 'bg-[#FB923C]' : 'bg-indigo-500'}`} />
          Lançamento Rápido
        </h2>
        <span className="text-[9px] font-bold bg-[#111C3A] border border-[#1E2D5A] text-slate-400 px-2 py-0.5 rounded-md uppercase tracking-wider">
          Homologação
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name input */}
        <div className="space-y-1.5" id="form-field-collaborator">
          <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-sky-400" /> Colaborador Responsável
          </label>
          <select
            value={colaboradorNome}
            onChange={handleNameSelectChange}
            className="w-full p-2.5 bg-[#0B142C] border border-[#1E2D5A] focus:border-[#38BDF8] rounded-xl text-xs text-white focus:outline-none transition-all font-medium cursor-pointer"
          >
            <option value="" className="bg-[#0B142C] text-slate-400">Selecione o Colaborador...</option>
            {colaboradores.map((c, idx) => (
              <option key={`act-colab-${c.nome}-${idx}`} value={c.nome} className="bg-[#0B142C] text-white">
                {c.nome}
              </option>
            ))}
          </select>
          {funcaoAtual && (
            <p className="text-[10px] text-slate-400 font-medium pl-0.5">Função: {funcaoAtual}</p>
          )}
        </div>

        {/* Sistema Selector (Sesc / Senac / Sesc-Senac) */}
        <div className="space-y-1.5" id="form-field-institution">
          <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-sky-400" /> Sistema
          </label>
          <div className="grid grid-cols-3 gap-2 bg-[#0B142C] p-1 rounded-xl border border-[#1E2D5A]">
            {sistemas.map((s) => (
              <button
                key={s}
                type="button"
                id={`brand-${s.replace('/', '-').toLowerCase()}-button`}
                onClick={() => handleSistemaChange(s)}
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  sistema === s
                    ? s === 'Sesc'
                      ? 'bg-[#0284C7] text-white shadow-md shadow-sky-900/40'
                      : s === 'Senac'
                        ? 'bg-[#EA580C] text-white shadow-md shadow-orange-900/40'
                        : 'bg-indigo-600 text-white shadow-md shadow-indigo-900/40'
                    : 'text-slate-400 hover:text-white hover:bg-[#15254A]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Operational Unit (filtrada pelo Sistema) */}
        <div className="space-y-1.5" id="form-field-unit">
          <label className="text-[11px] font-semibold text-slate-300">Unidade</label>
          <select
            value={unidade}
            onChange={(e) => setUnidade(e.target.value)}
            className="w-full p-2.5 bg-[#0B142C] border border-[#1E2D5A] focus:border-[#38BDF8] rounded-xl text-xs text-white focus:outline-none transition-all font-medium cursor-pointer"
          >
            <option value="" className="bg-[#0B142C] text-slate-400">Selecione a Unidade...</option>
            {unidadesFiltradas.map((un, idx) => (
              <option key={`act-un-${un.nome}-${idx}`} value={un.nome} className="bg-[#0B142C] text-white">
                {un.nome}
              </option>
            ))}
          </select>
        </div>

        {/* Grupo */}
        <div className="space-y-1.5" id="form-field-grupo">
          <label className="text-[11px] font-semibold text-slate-300">Grupo</label>
          <select
            value={grupoSelecionado}
            onChange={(e) => {
              setGrupoSelecionado(e.target.value);
              setIndicadorSelecionado('');
            }}
            className="w-full p-2.5 bg-[#0B142C] border border-[#1E2D5A] focus:border-[#38BDF8] rounded-xl text-xs text-white focus:outline-none transition-all font-medium cursor-pointer"
          >
            <option value="" className="bg-[#0B142C] text-slate-400">Selecione o grupo...</option>
            {grupos.map((g, idx) => (
              <option key={`act-grp-${g}-${idx}`} value={g} className="bg-[#0B142C] text-white">
                {g}
              </option>
            ))}
          </select>
        </div>

        {/* Indicador */}
        {grupoSelecionado && (
          <div className="space-y-1.5 transition-all duration-300" id="form-field-indicador">
            <label className="text-[11px] font-semibold text-slate-300">Indicador Executado</label>
            <select
              value={indicadorSelecionado}
              onChange={(e) => setIndicadorSelecionado(e.target.value)}
              className="w-full p-2.5 bg-[#0B142C] border border-[#1E2D5A] focus:border-[#38BDF8] rounded-xl text-xs text-white focus:outline-none transition-all font-medium cursor-pointer"
            >
              <option value="" className="bg-[#0B142C] text-slate-400">O que realizou exatamente?</option>
              {indicadoresFiltrados.map((item, idx) => (
                <option key={`act-ind-${item.nome}-${idx}`} value={item.nome} className="bg-[#0B142C] text-white">
                  {item.nome}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Quantity control */}
        <div className="space-y-1.5" id="form-field-quantity">
          <label className="text-[11px] font-semibold text-slate-300">Quantidade Produzida</label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              id="form-qty-minus"
              onClick={() => adjustQty(-5)}
              className="px-2.5 py-2.5 text-xs font-bold rounded-xl bg-[#111C3A] border border-[#1E2D5A] hover:bg-[#16254A] text-slate-300 transition-all flex items-center justify-center gap-0.5 cursor-pointer"
            >
              -5
            </button>
            <button
              type="button"
              id="form-qty-decrement"
              onClick={() => adjustQty(-1)}
              className="p-2.5 rounded-xl bg-[#111C3A] border border-[#1E2D5A] hover:bg-[#16254A] text-slate-300 transition-all cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <input
              type="number"
              min="1"
              value={quantidade}
              onChange={(e) => setQuantidade(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="w-full text-center font-mono font-bold text-base p-2 bg-[#0B142C] border border-[#1E2D5A] rounded-xl text-sky-400 focus:outline-none"
            />
            <button
              type="button"
              id="form-qty-increment"
              onClick={() => adjustQty(1)}
              className="p-2.5 rounded-xl bg-[#111C3A] border border-[#1E2D5A] hover:bg-[#16254A] text-slate-300 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              id="form-qty-plus"
              onClick={() => adjustQty(5)}
              className="px-2.5 py-2.5 text-xs font-bold rounded-xl bg-[#111C3A] border border-[#1E2D5A] hover:bg-[#16254A] text-slate-300 transition-all cursor-pointer"
            >
              +5
            </button>
          </div>
        </div>

        {/* Observação (opcional) */}
        <div className="space-y-1.5" id="form-field-observacao">
          <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-slate-400" /> Observação (opcional)
          </label>
          <textarea
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            rows={2}
            placeholder="Algum detalhe relevante sobre este lançamento..."
            className="w-full p-2.5 bg-[#0B142C] border border-[#1E2D5A] focus:border-[#38BDF8] rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none transition-all font-medium resize-none"
          />
        </div>

        {/* Notification alerts */}
        {errorMesssage && (
          <div id="form-error-alert" className="p-3 bg-red-950/80 border border-red-500/50 rounded-xl flex items-start gap-2.5 text-xs text-red-200 font-medium">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMesssage}</span>
          </div>
        )}

        {showSuccess && (
          <div id="form-success-alert" className="p-3 bg-emerald-950/80 border border-emerald-500/50 rounded-xl flex items-start gap-2.5 text-xs text-emerald-200 font-medium">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white">Lançamento Efetuado!</p>
              <p className="opacity-90 text-[10px] text-emerald-300">Indicador gravado com sucesso no registro provisório.</p>
            </div>
          </div>
        )}

        {/* Submit button */}
        <button
          type="submit"
          id="btn-submit-activity"
          disabled={loading}
          className={`w-full py-3 px-4 rounded-xl font-bold text-xs uppercase tracking-wider text-white shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
            loading 
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
              : sistema === 'Sesc' 
                ? 'bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 active:scale-98 shadow-sky-900/40' 
                : sistema === 'Senac'
                  ? 'bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 active:scale-98 shadow-orange-900/40'
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 active:scale-98 shadow-indigo-900/40'
          }`}
        >
          {loading ? 'Salvando Lançamento...' : 'Gravar Produção'}
        </button>
      </form>
    </div>
  );
}
