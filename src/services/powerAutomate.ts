/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Demanda } from '../types';

// Cole aqui a URL gerada pelo Power Automate depois de criar e salvar o fluxo
// (passo 4 das instruções). Enquanto estiver com o valor abaixo, a sincronização
// fica desligada e o app funciona só com localStorage, normalmente.
const POWER_AUTOMATE_URL = 'https://default3b1ce8fed23e405a999e424404635d.66.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/14/workflows/8a44c7a38dce4a749fbc55361f0b7db3/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=WAJaVV3taCDOsKg3le-XcUNDjLHmZ1Lwp1lqOFrwK1U';

export function sincronizacaoAtiva(): boolean {
  return POWER_AUTOMATE_URL.startsWith('https://');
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
