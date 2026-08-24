/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Demanda } from '../types';

// URL do fluxo de ESCRITA (envia novos lançamentos para a planilha)
const POWER_AUTOMATE_URL = 'https://default3b1ce8fed23e405a999e424404635d.66.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/14/workflows/8a44c7a38dce4a749fbc55361f0b7db3/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=WAJaVV3taCDOsKg3le-XcUNDjLHmZ1Lwp1lqOFrwK1U';

// URL do fluxo de LEITURA (busca todos os lançamentos da planilha)
const POWER_AUTOMATE_READ_URL = 'https://default3b1ce8fed23e405a999e424404635d.66.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/26/workflows/9653a8148a2246aeacfeeebe4535bd2d/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=d3Q7WEblSuESUIfdQR2PZZLQNC6bRq9HOvV0HW8hr7M';

export function sincronizacaoAtiva(): boolean {
  return POWER_AUTOMATE_URL.startsWith('https://');
}

export function leituraAtiva(): boolean {
  return POWER_AUTOMATE_READ_URL.startsWith('https://');
}

// Envia um lançamento novo para a planilha no SharePoint/OneDrive via Power Automate.
// É "fire-and-forget": roda em paralelo, não trava o app, e se falhar (sem internet,
// fluxo desligado, etc.) o lançamento já está salvo no localStorage de qualquer forma —
// só avisa no console para investigar depois.
export async function sincronizarLancamentoComExcel(demanda: Demanda): Promise<void> {
  if (!sincronizacaoAtiva()) return;

  try {
    const resp = await fetch(POWER_AUTOMATE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        colaborador: demanda.colaboradorNome,
        funcao: demanda.funcao,
        sistema: demanda.sistema,
        unidade: demanda.unidade,
        grupo: demanda.grupo,
        indicador: demanda.indicador,
        quantidade: demanda.quantidade,
        observacao: demanda.observacao || '',
      }),
    });

    if (!resp.ok) {
      console.warn('Falha ao sincronizar lançamento com a planilha:', resp.status, await resp.text());
    }
  } catch (err) {
    console.warn('Falha ao sincronizar lançamento com a planilha (rede/fluxo indisponível):', err);
  }
}

function paraNumero(valor: any, padrao: number): number {
  const n = Number(valor);
  return isNaN(n) ? padrao : n;
}

function paraDataISO(valor: any): string {
  if (!valor) return new Date().toISOString();
  const d = new Date(valor);
  if (!isNaN(d.getTime())) return d.toISOString();
  return new Date().toISOString();
}

function paraSistema(valor: any): Demanda['sistema'] {
  const s = String(valor || '').trim();
  if (s === 'Sesc/Senac' || s === 'Sesc' || s === 'Senac') return s as Demanda['sistema'];
  return 'Sesc';
}

// Busca todos os lançamentos direto da planilha — vira a fonte única de verdade
// pros dados, em vez de cada aparelho depender só do que foi salvo localmente nele.
// Retorna null se a leitura não estiver configurada ou se a chamada falhar; quem
// chama decide o que fazer nesse caso (normalmente, cair de volta pro localStorage).
export async function buscarLancamentosDoExcel(): Promise<Demanda[] | null> {
  if (!leituraAtiva()) return null;

  try {
    const resp = await fetch(POWER_AUTOMATE_READ_URL, { method: 'POST' });
    if (!resp.ok) {
      console.warn('Falha ao buscar lançamentos da planilha:', resp.status);
      return null;
    }
    const linhas: any[] = await resp.json();
    if (!Array.isArray(linhas)) return null;

    return linhas
      .filter((r) => r['Colaborador'] && String(r['Colaborador']).trim() !== '')
      .map((r): Demanda => ({
        id: paraNumero(r['ID'], Date.now()),
        colaboradorNome: String(r['Colaborador'] || '').trim(),
        funcao: String(r['Função'] || '').trim(),
        sistema: paraSistema(r['Sistema']),
        unidade: String(r['Unidade'] || '').trim(),
        grupo: String(r['Grupo'] || '').trim(),
        indicador: String(r['Indicador'] || '').trim(),
        quantidade: paraNumero(r['Quantidade'], 0),
        observacao: r['Observação'] ? String(r['Observação']).trim() : undefined,
        dataRegistro: paraDataISO(r['Data/Hora Registro'] || r['Data']),
      }));
  } catch (err) {
    console.warn('Falha ao buscar lançamentos da planilha (rede/fluxo indisponível):', err);
    return null;
  }
}