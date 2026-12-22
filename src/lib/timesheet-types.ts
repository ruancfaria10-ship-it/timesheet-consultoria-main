// src/lib/timesheet-types.ts
// Tipos compartilhados entre o painel do consultor (`/`), componentes de
// timesheet e a Central de Comando (`/admin`), evitando definições duplicadas.

/** Registro de apontamento formatado para a interface do consultor. */
export type TimeEntry = {
  id: string
  contractId: string
  contractName: string
  activity: string
  notes?: string
  start: number // timestamp em milissegundos (epoch ms)
  end: number | null
  edited?: boolean
}

/** Perfil de consultor/usuário armazenado na tabela `consultores`. */
export type Consultor = {
  id: string
  nome: string
  horas_minimas_mes: number
  avatar_url?: string
  status_ativo?: boolean
  is_convidado?: boolean
  em_recesso?: boolean
  especialidade?: string
  perfil?: string
}

/** Registro de auditoria exibido na aba Log de Alterações. */
export type LogAuditoria = {
  id: string
  created_at: string
  gestor_nome: string
  acao: string
  detalhes: string
}

/** Contrato de cliente cadastrado no sistema. */
export type Contrato = {
  id: string
  codigo: string
  nome: string
  status_ativo: boolean
  tipo: string
  fonte_pagamento: string
  teto_global_horas: number
  ciclo_inicio: number
  ciclo_fim: number
  ciclo_fat_inicio: number
  ciclo_fat_fim: number
  catalogo_atividades?: string[]
}

/** Ordem de Serviço (OS) vinculada a um contrato sob demanda. */
export type OrdemServico = {
  id: string
  contract_id: string
  codigo: string
  descricao: string
  status_ativa: boolean
  horas_previstas: number
}

/** Cabeçalho de uma versão da Linha de Base (matriz estrutural do contrato/OS). */
export type LinhaBase = {
  id: string
  contract_id: string
  os_id: string | null
  versao: number
  created_at: string
}

/** Linha individual de um consultor dentro de uma versão da Linha de Base. */
export type LinhaBaseItem = {
  id: string
  base_id: string
  user_id: string
  horas_teto: number
  atividades: string[]
  tipo_pagamento: 'horas' | 'fechado'
}

/** Disciplina/atividade com horas alocadas no ciclo mensal. */
export type AtividadeAlocada = {
  id: string
  dbId?: string
  nome: string
  horas: number
}

/** Alocação consolidada de um consultor em um contrato/ciclo. */
export type Alocacao = {
  consultorId: string
  horasTotais: number
  geralId?: string
  atividades: AtividadeAlocada[]
  tipo_pagamento?: 'horas' | 'fechado'
}

/** Registro bruto de apontamento retornado pela tabela `timesheets`. */
export type TimesheetLog = {
  id: string
  user_id: string
  contract_id: string
  os_id?: string
  activity: string
  start_at: string
  end_at: string | null
  notes?: string
}

/** Medição mensal (%) para contratos/itens do tipo preço fechado. */
export type Medicao = {
  id?: string
  contract_id: string
  os_id?: string | null
  user_id: string
  mes: string
  ano: string
  percentual: number
}

/** Paleta padrão utilizada nos gráficos da Central de Comando. */
export const CORES_GRAFICO = [
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
  '#f43f5e',
]
