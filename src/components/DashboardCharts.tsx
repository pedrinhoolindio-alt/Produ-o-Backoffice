/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { MoreHorizontal, Trophy, Clock } from 'lucide-react';
import { Demanda, Unidade } from '../types';

interface DashboardChartsProps {
  demandas: Demanda[];
  unidades: Unidade[];
  grupos: string[];
}

const GRUPO_COLORS = ['#38BDF8', '#FB923C', '#34D399', '#A78BFA', '#22D3EE', '#F472B6', '#FACC15'];

function tempoRelativo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMin = Math.round(diffMs / 60000);
  if (diffMin < 1) return 'agora';
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `há ${diffH} h`;
  const diffD = Math.round(diffH / 24);
  return `há ${diffD} d`;
}

export function DashboardCharts({ demandas, unidades, grupos }: DashboardChartsProps) {
  // 1. Produção por dia — real, a partir de dataRegistro de cada lançamento
  const producaoPorDia = useMemo(() => {
    const porDia = new Map<string, { Sesc: number; Senac: number; 'Sesc/Senac': number }>();
    demandas.forEach((d) => {
      const dia = new Date(d.dataRegistro).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      if (!porDia.has(dia)) porDia.set(dia, { Sesc: 0, Senac: 0, 'Sesc/Senac': 0 });
      porDia.get(dia)![d.sistema] += d.quantidade;
    });
    return Array.from(porDia.entries())
      .map(([dia, vals]) => ({ dia, ...vals }))
      .sort((a, b) => {
        const [da, ma] = a.dia.split('/').map(Number);
        const [db, mb] = b.dia.split('/').map(Number);
        return ma - mb || da - db;
      });
  }, [demandas]);

  // 2. Distribuição por Grupo — real, com percentual calculado sobre o total
  const distribuicaoGrupos = useMemo(() => {
    const totals = grupos.map((g, idx) => ({
      name: g,
      value: demandas.filter((d) => d.grupo === g).reduce((acc, cur) => acc + cur.quantidade, 0),
      color: GRUPO_COLORS[idx % GRUPO_COLORS.length],
    })).filter((g) => g.value > 0);
    const total = totals.reduce((acc, g) => acc + g.value, 0);
    return { items: totals, total };
  }, [demandas, grupos]);

  const maiorGrupo = distribuicaoGrupos.items.slice().sort((a, b) => b.value - a.value)[0];

  // 3. Produção por Unidade — real, top 8 por volume
  const producaoPorUnidade = useMemo(() => {
    return unidades
      .map((u) => {
        const Sesc = demandas.filter((d) => d.unidade === u.nome && d.sistema === 'Sesc').reduce((s, d) => s + d.quantidade, 0);
        const Senac = demandas.filter((d) => d.unidade === u.nome && d.sistema === 'Senac').reduce((s, d) => s + d.quantidade, 0);
        const Ambos = demandas.filter((d) => d.unidade === u.nome && d.sistema === 'Sesc/Senac').reduce((s, d) => s + d.quantidade, 0);
        return { unidade: u.nome, Sesc, Senac, 'Sesc/Senac': Ambos, total: Sesc + Senac + Ambos };
      })
      .filter((u) => u.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);
  }, [demandas, unidades]);

  // 4. Indicadores com maior volume — real, top 6
  const topIndicadores = useMemo(() => {
    const porIndicador = new Map<string, { grupo: string; total: number }>();
    demandas.forEach((d) => {
      const cur = porIndicador.get(d.indicador) || { grupo: d.grupo, total: 0 };
      cur.total += d.quantidade;
      porIndicador.set(d.indicador, cur);
    });
    return Array.from(porIndicador.entries())
      .map(([nome, v]) => ({ nome, ...v }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [demandas]);

  // 5. Lançamentos recentes — real, últimos 5 por data de registro
  const lancamentosRecentes = useMemo(() => {
    return demandas
      .slice()
      .sort((a, b) => new Date(b.dataRegistro).getTime() - new Date(a.dataRegistro).getTime())
      .slice(0, 5);
  }, [demandas]);

  // 6. Top colaboradores — real, por volume total produzido
  const topColaboradores = useMemo(() => {
    const porColab = new Map<string, number>();
    demandas.forEach((d) => porColab.set(d.colaboradorNome, (porColab.get(d.colaboradorNome) || 0) + d.quantidade));
    return Array.from(porColab.entries())
      .map(([nome, total]) => ({ nome, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [demandas]);

  const tooltipStyle = {
    backgroundColor: '#0F1A36',
    borderColor: '#263E73',
    borderRadius: '12px',
    color: '#fff',
    fontSize: '12px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
  };

  return (
    <div className="space-y-6" id="executive-charts-grid">
      {/* ROW 1: Produção por dia + Distribuição por Grupo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 dark-card glow-card p-5 flex flex-col justify-between" id="card-daily-production">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-sm font-bold text-white tracking-wide">Produção por dia</h3>
            <span className="text-[10px] font-semibold text-slate-400 bg-[#162544] px-2 py-0.5 rounded-full border border-slate-700">
              {demandas.length} lançamentos
            </span>
          </div>

          {producaoPorDia.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-xs text-slate-500">
              Sem lançamentos registrados ainda.
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={producaoPorDia} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1E2D5A" />
                  <XAxis dataKey="dia" tick={{ fill: '#94A3B8', fontSize: 10, fontWeight: 500 }} axisLine={{ stroke: '#1E2D5A' }} tickLine={false} />
                  <YAxis tick={{ fill: '#94A3B8', fontSize: 10, fontWeight: 500 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="Sesc" stackId="a" fill="#38BDF8" radius={[0, 0, 0, 0]} name="Sesc" />
                  <Bar dataKey="Senac" stackId="a" fill="#FB923C" radius={[0, 0, 0, 0]} name="Senac" />
                  <Bar dataKey="Sesc/Senac" stackId="a" fill="#818CF8" radius={[4, 4, 0, 0]} name="Sesc/Senac" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="flex items-center justify-center gap-6 mt-3 text-xs font-semibold">
            <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" /><span className="text-slate-300">Sesc</span></div>
            <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#FB923C]" /><span className="text-slate-300">Senac</span></div>
            <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#818CF8]" /><span className="text-slate-300">Sesc/Senac</span></div>
          </div>
        </div>

        <div className="lg:col-span-5 dark-card glow-card p-5 flex flex-col justify-between" id="card-activity-distribution">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-display text-sm font-bold text-white tracking-wide">Distribuição por Grupo</h3>
          </div>

          {distribuicaoGrupos.items.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500">Sem dados suficientes.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center flex-1">
              <div className="sm:col-span-7 relative h-[170px] flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Pie data={distribuicaoGrupos.items} cx="50%" cy="50%" innerRadius={45} outerRadius={68} paddingAngle={3} dataKey="value">
                      {distribuicaoGrupos.items.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="#0B142C" strokeWidth={2} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                {maiorGrupo && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
                    <span className="text-[9px] text-slate-400 font-bold uppercase truncate max-w-[110px]">{maiorGrupo.name}</span>
                    <span className="text-sm font-extrabold text-white">
                      {Math.round((maiorGrupo.value / distribuicaoGrupos.total) * 100)}%
                    </span>
                  </div>
                )}
              </div>

              <div className="sm:col-span-5 space-y-1.5 text-[11px]">
                {distribuicaoGrupos.items.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-1.5 py-0.5">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="text-slate-300 font-medium truncate" title={item.name}>{item.name}</span>
                    </div>
                    <span className="text-slate-400 font-mono text-[10px]">
                      {Math.round((item.value / distribuicaoGrupos.total) * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ROW 2: Produção por Unidade + Indicadores com maior volume */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 dark-card glow-card p-5 flex flex-col justify-between" id="card-unit-performance">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-bold text-white tracking-wide">Produção por Unidade</h3>
          </div>

          {producaoPorUnidade.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-xs text-slate-500">Sem lançamentos registrados ainda.</div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={producaoPorUnidade} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1E2D5A" />
                  <XAxis dataKey="unidade" tick={{ fill: '#94A3B8', fontSize: 9, fontWeight: 600 }} axisLine={{ stroke: '#1E2D5A' }} tickLine={false} interval={0} angle={-20} textAnchor="end" height={50} />
                  <YAxis tick={{ fill: '#94A3B8', fontSize: 10, fontWeight: 500 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="Sesc" fill="#0284c7" radius={[3, 3, 0, 0]} barSize={8} name="Sesc" />
                  <Bar dataKey="Senac" fill="#f97316" radius={[3, 3, 0, 0]} barSize={8} name="Senac" />
                  <Bar dataKey="Sesc/Senac" fill="#818CF8" radius={[3, 3, 0, 0]} barSize={8} name="Sesc/Senac" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="text-center text-[10px] text-slate-400 font-medium mt-1">
            Top {producaoPorUnidade.length} unidades por volume produzido
          </div>
        </div>

        <div className="lg:col-span-5 dark-card glow-card p-5 flex flex-col justify-between" id="card-top-indicadores">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-bold text-white tracking-wide">Indicadores com maior volume</h3>
          </div>

          {topIndicadores.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500">Sem lançamentos registrados ainda.</div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[10px] uppercase font-bold text-slate-400 border-b border-slate-800 pb-2">
                    <th className="pb-2 font-semibold">Indicador</th>
                    <th className="pb-2 font-semibold">Grupo</th>
                    <th className="pb-2 font-semibold text-right">Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {topIndicadores.map((item) => (
                    <tr key={item.nome} className="hover:bg-white/5 transition-colors">
                      <td className="py-2 text-slate-200 font-medium truncate max-w-[150px]" title={item.nome}>{item.nome}</td>
                      <td className="py-2 text-slate-400 text-[10px] truncate max-w-[100px]" title={item.grupo}>{item.grupo}</td>
                      <td className="py-2 text-right font-mono font-bold text-sky-300">{item.total.toLocaleString('pt-BR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ROW 3: Lançamentos recentes + Top colaboradores */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 dark-card glow-card p-5 flex flex-col justify-between" id="card-recent-activities-table">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-bold text-white tracking-wide flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Lançamentos recentes
            </h3>
          </div>

          {lancamentosRecentes.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500">Nenhum lançamento ainda.</div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[10px] uppercase font-bold text-slate-400 border-b border-slate-800 pb-2">
                    <th className="pb-2 font-semibold">Indicador</th>
                    <th className="pb-2 font-semibold">Colaborador</th>
                    <th className="pb-2 font-semibold">Unidade</th>
                    <th className="pb-2 font-semibold text-right">Qtd</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {lancamentosRecentes.map((d) => (
                    <tr key={d.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-2.5 pr-2">
                        <p className="text-slate-200 font-medium text-xs truncate max-w-[200px]" title={d.indicador}>{d.indicador}</p>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">{tempoRelativo(d.dataRegistro)}</p>
                      </td>
                      <td className="py-2.5 text-slate-300 text-xs font-medium">{d.colaboradorNome}</td>
                      <td className="py-2.5 text-slate-400 text-[11px] truncate max-w-[130px]" title={d.unidade}>{d.unidade}</td>
                      <td className="py-2.5 text-right font-mono font-bold text-slate-200">{d.quantidade}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 dark-card glow-card p-5 flex flex-col justify-between" id="card-top-colaboradores">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-sm font-bold text-white tracking-wide flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              Top colaboradores
            </h3>
          </div>

          {topColaboradores.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500">Sem lançamentos registrados ainda.</div>
          ) : (
            <div className="space-y-3 flex-1">
              {topColaboradores.map((c, idx) => (
                <div key={c.nome} className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-[#111C3A] border border-[#1E2D5A] flex items-center justify-center text-[10px] font-bold text-slate-400 shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-semibold text-slate-200 flex-1 truncate">{c.nome}</span>
                  <span className="text-xs font-mono font-bold text-sky-300">{c.total.toLocaleString('pt-BR')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
