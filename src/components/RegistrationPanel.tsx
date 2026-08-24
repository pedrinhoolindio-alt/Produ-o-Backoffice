/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Plus, Trash2, RotateCcw, AlertCircle, CheckCircle, Tag, Sliders, MapPin, Briefcase, PlusCircle, User, UploadCloud } from 'lucide-react';
import { Unidade, Indicador, Colaborador } from '../types';

interface RegistrationPanelProps {
  unidades: Unidade[];
  grupos: string[];
  indicadores: Indicador[];
  colaboradores: Colaborador[];
  onAddUnidade: (nome: string, sistema: 'Sesc' | 'Senac' | 'Ambos') => void;
  onDeleteUnidade: (nome: string) => void;
  onAddGrupo: (nome: string) => void;
  onDeleteGrupo: (nome: string) => void;
  onAddIndicador: (grupo: string, nome: string) => void;
  onDeleteIndicador: (nome: string) => void;
  onAddColaborador: (nome: string, funcao: string) => void;
  onDeleteColaborador: (nome: string) => void;
  onRestoreDefaults: () => void;
  onOpenImportModal?: () => void;
}

export function RegistrationPanel({
  unidades,
  grupos,
  indicadores,
  colaboradores,
  onAddUnidade,
  onDeleteUnidade,
  onAddGrupo,
  onDeleteGrupo,
  onAddIndicador,
  onDeleteIndicador,
  onAddColaborador,
  onDeleteColaborador,
  onRestoreDefaults,
  onOpenImportModal,
}: RegistrationPanelProps) {
  const [activeTab, setActiveTab] = useState<'colaborador' | 'unidade' | 'grupo' | 'indicador'>('colaborador');

  // Registration States
  const [newColaboradorNome, setNewColaboradorNome] = useState('');
  const [newColaboradorFuncao, setNewColaboradorFuncao] = useState('');
  const [newUnidadeNome, setNewUnidadeNome] = useState('');
  const [newUnidadeSistema, setNewUnidadeSistema] = useState<'Sesc' | 'Senac' | 'Ambos'>('Ambos');
  const [newGrupoNome, setNewGrupoNome] = useState('');
  const [selectedGrupo, setSelectedGrupo] = useState('');
  const [newIndicadorNome, setNewIndicadorNome] = useState('');

  // Info alerts
  const [msg, setMsg] = useState({ text: '', type: '' });

  const showMsg = (text: string, type: 'success' | 'error') => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: '', type: '' }), 3000);
  };

  const handleCreateColaborador = (e: React.FormEvent) => {
    e.preventDefault();
    const nome = newColaboradorNome.trim();
    const funcao = newColaboradorFuncao.trim();
    if (!nome) {
      showMsg('Informe o nome do Colaborador.', 'error');
      return;
    }
    if (!funcao) {
      showMsg('Informe a Função do Colaborador.', 'error');
      return;
    }
    if (colaboradores.some(c => c.nome.toLowerCase() === nome.toLowerCase())) {
      showMsg('Este colaborador já está cadastrado.', 'error');
      return;
    }
    onAddColaborador(nome, funcao);
    setNewColaboradorNome('');
    setNewColaboradorFuncao('');
    showMsg(`Colaborador "${nome}" cadastrado com sucesso!`, 'success');
  };

  const handleCreateUnidade = (e: React.FormEvent) => {
    e.preventDefault();
    const nome = newUnidadeNome.trim();
    if (!nome) {
      showMsg('Informe o nome da Unidade.', 'error');
      return;
    }
    if (unidades.some(un => un.nome.toLowerCase() === nome.toLowerCase())) {
      showMsg('Esta unidade já está cadastrada.', 'error');
      return;
    }
    onAddUnidade(nome, newUnidadeSistema);
    setNewUnidadeNome('');
    showMsg(`Unidade "${nome}" cadastrada com sucesso!`, 'success');
  };

  const handleCreateGrupo = (e: React.FormEvent) => {
    e.preventDefault();
    const nome = newGrupoNome.trim();
    if (!nome) {
      showMsg('Informe o nome do Grupo.', 'error');
      return;
    }
    if (grupos.some(g => g.toLowerCase() === nome.toLowerCase())) {
      showMsg('Este grupo já existe.', 'error');
      return;
    }
    onAddGrupo(nome);
    setNewGrupoNome('');
    showMsg(`Grupo "${nome}" cadastrado com sucesso!`, 'success');
  };

  const handleCreateIndicador = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGrupo) {
      showMsg('Selecione um Grupo.', 'error');
      return;
    }
    const nome = newIndicadorNome.trim();
    if (!nome) {
      showMsg('Informe o Indicador.', 'error');
      return;
    }
    if (indicadores.some(i => i.nome.toLowerCase() === nome.toLowerCase())) {
      showMsg('Este indicador já existe.', 'error');
      return;
    }
    onAddIndicador(selectedGrupo, nome);
    setNewIndicadorNome('');
    showMsg(`Indicador "${nome}" adicionado!`, 'success');
  };

  return (
    <div className="dark-card glow-card p-5 relative overflow-hidden" id="registration-panel-card">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#1E2D5A]">
        <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
          <Sliders className="w-4 h-4 text-sky-400" />
          Configuração de Estrutura
        </h2>
        <div className="flex items-center gap-2">
          {onOpenImportModal && (
            <button
              onClick={onOpenImportModal}
              className="p-1 px-2.5 rounded-lg text-[10px] font-bold text-sky-400 hover:text-white bg-[#111C3A] hover:bg-[#16254A] border border-[#1E2D5A] transition-all flex items-center gap-1 cursor-pointer"
              title="Importar planilha de dados"
            >
              <UploadCloud className="w-3 h-3" />
              Importar Planilha
            </button>
          )}
          <button
            onClick={onRestoreDefaults}
            className="p-1 px-2.5 rounded-lg text-[10px] font-bold text-slate-400 hover:text-white bg-[#111C3A] hover:bg-[#16254A] border border-[#1E2D5A] transition-all flex items-center gap-1 cursor-pointer"
            title="Restaurar padrões da planilha"
          >
            <RotateCcw className="w-3 h-3" />
            Redefinir Padrões
          </button>
        </div>
      </div>

      <p className="text-[11px] text-slate-400 mb-4 leading-relaxed">
        Personalize o sistema cadastrando novos colaboradores, unidades, grupos ou indicadores de produção de acordo com a sua operação.
      </p>

      {/* Tabs list */}
      <div className="grid grid-cols-4 gap-1 bg-[#0B142C] p-1 rounded-xl mb-4 border border-[#1E2D5A] select-none">
        <button
          type="button"
          onClick={() => { setActiveTab('colaborador'); setMsg({ text: '', type: '' }); }}
          className={`py-1.5 text-[9px] sm:text-[10px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeTab === 'colaborador' ? 'bg-[#15254A] text-sky-300 border border-sky-500/30 shadow-xs' : 'text-slate-400 hover:text-white'
          }`}
        >
          <User className="w-3 h-3 text-indigo-400" />
          Colaboradores
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('unidade'); setMsg({ text: '', type: '' }); }}
          className={`py-1.5 text-[9px] sm:text-[10px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeTab === 'unidade' ? 'bg-[#15254A] text-sky-300 border border-sky-500/30 shadow-xs' : 'text-slate-400 hover:text-white'
          }`}
        >
          <MapPin className="w-3 h-3 text-sky-400" />
          Unidades
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('grupo'); setMsg({ text: '', type: '' }); }}
          className={`py-1.5 text-[9px] sm:text-[10px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeTab === 'grupo' ? 'bg-[#15254A] text-sky-300 border border-sky-500/30 shadow-xs' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Briefcase className="w-3 h-3 text-amber-400" />
          Grupos
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('indicador'); setMsg({ text: '', type: '' }); }}
          className={`py-1.5 text-[9px] sm:text-[10px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
            activeTab === 'indicador' ? 'bg-[#15254A] text-sky-300 border border-sky-500/30 shadow-xs' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Tag className="w-3 h-3 text-emerald-400" />
          Indicadores
        </button>
      </div>

      {/* Feedback Message */}
      {msg.text && (
        <div className={`p-2.5 rounded-lg border text-[10px] font-semibold mb-4 flex items-center gap-1.5 ${
          msg.type === 'success' ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200' : 'bg-red-950/80 border-red-500/50 text-red-200'
        }`}>
          {msg.type === 'success' ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Colaborador tab body */}
      {activeTab === 'colaborador' && (
        <div className="space-y-4" id="tab-body-colaborador">
          <form onSubmit={handleCreateColaborador} className="space-y-1.5">
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Nome (ex: João de Sousa)"
                value={newColaboradorNome}
                onChange={(e) => setNewColaboradorNome(e.target.value)}
                className="flex-1 p-2 bg-[#0B142C] border border-[#1E2D5A] focus:border-[#38BDF8] rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none font-medium"
              />
              <input
                type="text"
                placeholder="Função (ex: Assistente)"
                value={newColaboradorFuncao}
                onChange={(e) => setNewColaboradorFuncao(e.target.value)}
                className="flex-1 p-2 bg-[#0B142C] border border-[#1E2D5A] focus:border-[#38BDF8] rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none font-medium"
              />
              <button
                type="submit"
                className="p-2 bg-sky-600 text-white rounded-xl hover:bg-sky-500 active:scale-95 flex items-center justify-center cursor-pointer font-bold text-xs shrink-0"
                title="Adicionar Colaborador"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Colaborador items list */}
          <div className="max-h-[140px] overflow-y-auto space-y-1.5 divide-y divide-[#15254A] pr-1">
            {colaboradores.map((c, idx) => (
              <div key={`reg-colab-${c.nome}-${idx}`} className="flex items-center justify-between py-1.5 text-xs font-semibold text-slate-200">
                <span className="flex flex-col">
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <span className="w-1.5 h-3 bg-indigo-500 rounded-full" />
                    {c.nome}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium pl-3">{c.funcao}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteColaborador(c.nome);
                    showMsg(`Colaborador "${c.nome}" removido.`, 'success');
                  }}
                  disabled={colaboradores.length <= 1}
                  className="p-1 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-30 cursor-pointer"
                  title="Excluir Colaborador"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Unidade tab body */}
      {activeTab === 'unidade' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateUnidade} className="space-y-1.5">
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Ex: Senac Iguatu, Sesc Barbalha"
                value={newUnidadeNome}
                onChange={(e) => setNewUnidadeNome(e.target.value)}
                className="flex-1 p-2 bg-[#0B142C] border border-[#1E2D5A] focus:border-[#38BDF8] rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none font-medium"
              />
              <select
                value={newUnidadeSistema}
                onChange={(e) => setNewUnidadeSistema(e.target.value as 'Sesc' | 'Senac' | 'Ambos')}
                className="p-2 bg-[#0B142C] border border-[#1E2D5A] focus:border-[#38BDF8] rounded-xl text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                <option value="Sesc" className="bg-[#0B142C] text-white">Sesc</option>
                <option value="Senac" className="bg-[#0B142C] text-white">Senac</option>
                <option value="Ambos" className="bg-[#0B142C] text-white">Ambos</option>
              </select>
              <button
                type="submit"
                className="p-2 bg-sky-600 text-white rounded-xl hover:bg-sky-500 active:scale-95 flex items-center justify-center cursor-pointer font-bold text-xs shrink-0"
                title="Adicionar Unidade"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Unidade items list */}
          <div className="max-h-[140px] overflow-y-auto space-y-1.5 divide-y divide-[#15254A] pr-1">
            {unidades.map((un, idx) => (
              <div key={`reg-un-${un.nome}-${idx}`} className="flex items-center justify-between py-1.5 text-xs font-semibold text-slate-200">
                <span className="flex items-center gap-1.5 text-slate-200">
                  <span className="w-1.5 h-3 bg-sky-500 rounded-full" />
                  {un.nome}
                  <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded ${
                    un.sistema === 'Sesc' ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30' :
                    un.sistema === 'Senac' ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30' :
                    'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                  }`}>
                    {un.sistema}
                  </span>
                </span>
                <button
                  onClick={() => {
                    onDeleteUnidade(un.nome);
                    showMsg(`Unidade "${un.nome}" removida.`, 'success');
                  }}
                  disabled={unidades.length <= 1}
                  className="p-1 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-30 cursor-pointer"
                  title="Excluir Unidade"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grupo tab body */}
      {activeTab === 'grupo' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateGrupo} className="flex gap-1.5">
            <input
              type="text"
              placeholder="Ex: Gestão Atendente Backoffice"
              value={newGrupoNome}
              onChange={(e) => setNewGrupoNome(e.target.value)}
              className="flex-1 p-2 bg-[#0B142C] border border-[#1E2D5A] focus:border-[#38BDF8] rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none font-medium"
            />
            <button
              type="submit"
              className="p-2 bg-sky-600 text-white rounded-xl hover:bg-sky-500 active:scale-95 flex items-center justify-center cursor-pointer font-bold text-xs shrink-0"
              title="Adicionar Grupo"
            >
              <PlusCircle className="w-4 h-4" />
            </button>
          </form>

          {/* Grupo list */}
          <div className="max-h-[140px] overflow-y-auto space-y-1.5 divide-y divide-[#15254A] pr-1">
            {grupos.map((g, idx) => (
              <div key={`reg-grp-${g}-${idx}`} className="flex items-center justify-between py-1.5 text-xs font-semibold text-slate-200">
                <span className="truncate text-slate-200 pr-2" title={g}>{g}</span>
                <button
                  onClick={() => {
                    onDeleteGrupo(g);
                    showMsg(`Grupo "${g}" removido.`, 'success');
                  }}
                  disabled={grupos.length <= 1}
                  className="p-1 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-30 cursor-pointer"
                  title="Excluir Grupo"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Indicador tab body */}
      {activeTab === 'indicador' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateIndicador} className="space-y-3">
            <div className="space-y-1">
              <select
                value={selectedGrupo}
                onChange={(e) => setSelectedGrupo(e.target.value)}
                className="w-full p-2 bg-[#0B142C] border border-[#1E2D5A] focus:border-[#38BDF8] rounded-xl text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                <option value="" className="bg-[#0B142C] text-slate-400">Selecione o Grupo...</option>
                {grupos.map((g, idx) => (
                  <option key={`sel-grp-${g}-${idx}`} value={g} className="bg-[#0B142C] text-white">
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Ex: Relatórios consolidados, Chat de Atendimento"
                value={newIndicadorNome}
                onChange={(e) => setNewIndicadorNome(e.target.value)}
                className="flex-1 p-2 bg-[#0B142C] border border-[#1E2D5A] focus:border-[#38BDF8] rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none font-medium"
              />
              <button
                type="submit"
                className="p-2 bg-sky-600 text-white rounded-xl hover:bg-sky-500 active:scale-95 flex items-center justify-center cursor-pointer font-bold text-xs shrink-0"
                title="Adicionar Indicador"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Indicadores list grouping */}
          <div className="max-h-[140px] overflow-y-auto space-y-3.5 pr-1 divide-y divide-[#15254A]">
            {grupos.map((g, gIdx) => {
              const itens = indicadores.filter(i => i.grupo === g);
              if (itens.length === 0) return null;
              return (
                <div key={`ind-grp-${g}-${gIdx}`} className="pt-2">
                  <header className="text-[9px] font-bold text-sky-400 uppercase tracking-widest mb-1 outline-none">
                    {g}
                  </header>
                  <div className="space-y-1 pl-1">
                    {itens.map((item, itemIdx) => (
                      <div key={`ind-item-${item.nome}-${itemIdx}`} className="flex items-center justify-between text-[11px] font-medium text-slate-300 hover:bg-[#111C3A] rounded-md py-1 px-1.5">
                        <span className="truncate">{item.nome}</span>
                        <button
                          onClick={() => {
                            onDeleteIndicador(item.nome);
                            showMsg(`Indicador "${item.nome}" removido.`, 'success');
                          }}
                          className="p-0.5 rounded text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                          title="Excluir indicador"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
