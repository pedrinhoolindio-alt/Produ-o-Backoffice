/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ClipboardList,
  Users,
  ListChecks,
  Target,
} from 'lucide-react';
import { Demanda } from '../types';

interface KPICardsProps {
  demandas: Demanda[];
}

const META_MENSAL = 1500;

export function KPICards({ demandas }: KPICardsProps) {
  // Métricas reais, calculadas a partir dos lançamentos — sem valores fixos/fabricados.
  const totalVolume = demandas.reduce((sum, d) => sum + d.quantidade, 0);
  const totalLancamentos = demandas.length;
  const colaboradoresAtivos = new Set(demandas.map((d) => d.colaboradorNome)).size;
  const indicadoresEmUso = new Set(demandas.map((d) => d.indicador)).size;
  const percentualMeta = Math.min(100, Math.round((totalVolume / META_MENSAL) * 100));

  const cards = [
    {
      id: 'kpi-total-volume',
      label: 'Total produzido',
      value: totalVolume.toLocaleString('pt-BR'),
      icon: ClipboardList,
      badgeClass: 'bg-blue-600/30 border-blue-500/40 text-sky-400',
    },
    {
      id: 'kpi-lancamentos',
      label: 'Lançamentos registrados',
      value: totalLancamentos.toLocaleString('pt-BR'),
      icon: ListChecks,
      badgeClass: 'bg-teal-500/20 border-teal-400/40 text-teal-300',
    },
    {
      id: 'kpi-colaboradores-ativos',
      label: 'Colaboradores ativos',
      value: colaboradoresAtivos.toLocaleString('pt-BR'),
      icon: Users,
      badgeClass: 'bg-amber-500/20 border-amber-400/40 text-amber-400',
    },
  ];

  return (
    <div id="kpi-dashboard-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.id} id={card.id} className="dark-card glow-card p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">{card.label}</span>
              <div className={`w-8 h-8 rounded-full border flex items-center justify-center ${card.badgeClass}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl sm:text-3xl font-black font-display text-white tracking-tight">
                {card.value}
              </span>
              <p className="text-[10px] text-slate-500 font-medium mt-1">
                {indicadoresEmUso} indicadores distintos em uso
              </p>
            </div>
          </div>
        );
      })}

      {/* Meta do mês — barra de progresso real (substitui a "Eficiência Geral" fabricada) */}
      <div id="kpi-meta-mensal" className="dark-card glow-card p-4 sm:p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300">Meta do mês</span>
          <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
            <Target className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <span className="text-2xl sm:text-3xl font-black font-display text-white tracking-tight">
            {percentualMeta}%
          </span>
          <div className="w-full h-1.5 rounded-full bg-[#111C3A] overflow-hidden mt-2.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-500"
              style={{ width: `${percentualMeta}%` }}
            />
          </div>
          <p className="text-[10px] text-slate-500 font-medium mt-1.5">
            {totalVolume.toLocaleString('pt-BR')} de {META_MENSAL.toLocaleString('pt-BR')}
          </p>
        </div>
      </div>
    </div>
  );
}
