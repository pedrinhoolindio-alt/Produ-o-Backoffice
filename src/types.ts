/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Sistema = 'Sesc' | 'Senac' | 'Sesc/Senac';

export interface Colaborador {
  nome: string;
  funcao: string;
}

export interface Unidade {
  nome: string;
  // 'Ambos' = aparece independente do Sistema escolhido no formulário
  sistema: 'Sesc' | 'Senac' | 'Ambos';
}

export interface Indicador {
  nome: string;
  grupo: string;
}

export interface Demanda {
  id: number;
  colaboradorNome: string;
  funcao: string;
  sistema: Sistema;
  unidade: string;
  grupo: string;
  indicador: string;
  quantidade: number;
  observacao?: string;
  dataRegistro: string;
}
