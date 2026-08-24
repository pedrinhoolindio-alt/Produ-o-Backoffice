/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  LayoutDashboard,
  BarChart3,
  ClipboardList,
  Users,
  BookOpen,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
  UploadCloud,
  Download
} from 'lucide-react';
import { Sistema } from '../types';

export type NavigationTab = 'overview' | 'relatorios' | 'atividades' | 'colaboradores' | 'casa-dashboard' | 'config';

interface SidebarProps {
  currentTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  selectedCasaFilter?: Sistema | 'all';
  onSelectCasaFilter?: (casa: Sistema | 'all') => void;
  totalDemandas: number;
  totalVolume: number;
  totalColaboradores: number;
  metaMensal: number;
  onOpenImportModal: () => void;
  onExportExcel: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  currentTab,
  onSelectTab,
  selectedCasaFilter = 'all',
  onSelectCasaFilter,
  totalDemandas,
  totalVolume,
  totalColaboradores,
  metaMensal,
  onOpenImportModal,
  onExportExcel,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navItems = [
    {
      id: 'overview' as NavigationTab,
      label: 'Visão Geral',
      icon: LayoutDashboard,
    },
    {
      id: 'relatorios' as NavigationTab,
      label: 'Relatórios',
      icon: BarChart3,
    },
    {
      id: 'atividades' as NavigationTab,
      label: 'Atividades',
      icon: ClipboardList,
    },
    {
      id: 'colaboradores' as NavigationTab,
      label: 'Colaboradores',
      icon: Users,
    },
    {
      id: 'casa-dashboard' as NavigationTab,
      label: 'Cursos',
      icon: BookOpen,
    },
    {
      id: 'config' as NavigationTab,
      label: 'Configurações',
      icon: Settings,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden animate-fadeIn"
          onClick={onCloseMobile}
        />
      )}

      {/* Main Sidebar Container */}
      <aside
        id="app-sidebar"
        className={`fixed top-0 bottom-0 left-0 z-40 bg-[#0A1227] border-r border-[#1B2A52] flex flex-col justify-between transition-all duration-300 ease-in-out shadow-2xl ${
          isCollapsed ? 'w-20' : 'w-64'
        } ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Header / Sesc & Senac Brand Logo */}
        <div className="p-4 border-b border-[#1B2A52] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-hidden">
            {/* Custom Sesc & Senac Stylized Badges matching top left of image */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Sesc badge */}
              <div className="px-2 py-1 rounded bg-[#0284c7] text-white font-black text-xs italic tracking-tighter shadow-sm flex items-center justify-center">
                Sesc
              </div>
              {/* Senac badge */}
              <div className="px-2 py-1 rounded bg-[#ea580c] text-white font-black text-xs italic tracking-tighter shadow-sm flex items-center justify-center">
                Senac
              </div>
            </div>

            {!isCollapsed && (
              <div className="overflow-hidden ml-1">
                <span className="font-display font-bold text-white text-xs tracking-tight block truncate">
                  Fecomércio CE
                </span>
                <span className="text-[10px] text-sky-400 font-mono font-medium block truncate">
                  Produtividade
                </span>
              </div>
            )}
          </div>

          {/* Desktop Collapse Button */}
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#16254A] transition-all cursor-pointer"
            title={isCollapsed ? 'Expandir Menu' : 'Recolher Menu'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#16254A] transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick actions: import / export the real spreadsheet data */}
        <div className={`p-3 pb-0 ${isCollapsed ? 'space-y-2' : 'flex gap-2'}`}>
          <button
            type="button"
            onClick={onOpenImportModal}
            title="Importar planilha"
            className={`flex items-center justify-center gap-1.5 rounded-xl text-[11px] font-bold text-sky-300 bg-[#111C3A] border border-[#1E2D5A] hover:bg-[#16254A] hover:border-sky-500/40 transition-all cursor-pointer ${
              isCollapsed ? 'w-full py-2' : 'flex-1 py-2'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5 shrink-0" />
            {!isCollapsed && <span>Importar</span>}
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            title="Exportar Excel"
            className={`flex items-center justify-center gap-1.5 rounded-xl text-[11px] font-bold text-emerald-300 bg-[#111C3A] border border-[#1E2D5A] hover:bg-[#16254A] hover:border-emerald-500/40 transition-all cursor-pointer ${
              isCollapsed ? 'w-full py-2' : 'flex-1 py-2'
            }`}
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            {!isCollapsed && <span>Exportar</span>}
          </button>
        </div>

        {/* Scrollable Navigation Area */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  if (isMobileOpen) onCloseMobile();
                }}
                id={`nav-link-${item.id}`}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer relative ${
                  isActive
                    ? 'bg-[#15254A] text-white font-bold border-l-4 border-l-[#38BDF8] shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-white/5 font-medium'
                }`}
                title={item.label}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#38BDF8]' : 'text-slate-400'}`} />

                {!isCollapsed && (
                  <span className="text-xs truncate tracking-wide">
                    {item.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Sidebar Bottom / Config & System Status */}
        <div className="p-3 border-t border-[#1B2A52] space-y-2 bg-[#091024]">
          {/* Real progress toward the monthly target — replaces the previous static/fake card */}
          {!isCollapsed && (
            <div className="px-3 py-2.5 rounded-xl bg-[#0B142C] border border-[#1E2D5A] space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-400 font-semibold uppercase tracking-wider">Meta do mês</span>
                <span className="font-mono font-bold text-sky-400">
                  {Math.min(100, Math.round((totalVolume / metaMensal) * 100))}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#111C3A] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.round((totalVolume / metaMensal) * 100))}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-0.5">
                <span>{totalVolume.toLocaleString('pt-BR')} / {metaMensal.toLocaleString('pt-BR')}</span>
                <span>{totalColaboradores} colab. · {totalDemandas} lanç.</span>
              </div>
            </div>
          )}

          {/* Quick Config Button */}
          <button
            type="button"
            onClick={() => onSelectTab('config')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              currentTab === 'config'
                ? 'bg-[#15254A] text-white font-bold'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span>Configurações</span>}
          </button>

          {/* System Status Pill */}
          {!isCollapsed && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#070D1E] border border-[#16254A] text-[11px] text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
              <span className="truncate">Sistema Operacional Ativo</span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
