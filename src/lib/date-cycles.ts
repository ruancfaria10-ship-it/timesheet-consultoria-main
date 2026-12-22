// src/lib/date-cycles.ts
// Utilitário compartilhado para nomes de meses, lista dinâmica de anos,
// formatação de datas locais e cálculo de limites de ciclos contratuais.

/** Nomes completos dos meses em português (índice 0 = Janeiro, 11 = Dezembro). */
export const MESES_NOME = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

/**
 * Gera dinamicamente a lista de anos disponíveis para seletores e filtros.
 * Garante no mínimo até 2028 (e sempre `anoAtual + futureOffset` nos anos seguintes),
 * evitando anos travados manualmente no código.
 *
 * @param startYear Ano inicial da série histórica (padrão: 2025).
 * @param futureOffset Quantidade de anos futuros além do ano atual (padrão: 2).
 * @returns Array de anos em string (ex.: ['2025', '2026', '2027', '2028']).
 */
export function getAvailableYears(startYear = 2025, futureOffset = 2): string[] {
  const endYear = Math.max(new Date().getFullYear() + futureOffset, 2028)
  return Array.from({ length: endYear - startYear + 1 }, (_, i) => String(startYear + i))
}

/** Lista pronta de anos disponíveis para uso direto nos seletores `<Select>`. */
export const ANOS_DISPONIVEIS = getAvailableYears()

/**
 * Formata um objeto Date como string ISO local (`YYYY-MM-DD`),
 * sem sofrer deslocamento de fuso horário (UTC).
 */
export function getLocalISODate(d: Date): string {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Calcula os timestamps (ms) de início e fim de um ciclo de pagamento/faturamento
 * de um contrato para um determinado mês/ano de referência.
 *
 * Quando `cInicio > cFim` (ex.: ciclo do dia 25 ao dia 24), o início pertence ao
 * mês anterior (inclusive virando de Janeiro para Dezembro do ano anterior).
 *
 * @param cInicio Dia inicial do ciclo (1–31).
 * @param cFim Dia final do ciclo (1–31).
 * @param monthStr Mês de referência (base 0: '0' = Janeiro, '11' = Dezembro).
 * @param yearStr Ano de referência (ex.: '2027').
 */
export function getCycleBoundsForContract(
  cInicio: number,
  cFim: number,
  monthStr: string,
  yearStr: string,
): { start: number; end: number } {
  const month = parseInt(monthStr)
  const year = parseInt(yearStr)
  let start: number
  let end: number

  if (cInicio > cFim) {
    const startMonth = month === 0 ? 11 : month - 1
    const startYear = month === 0 ? year - 1 : year
    start = new Date(startYear, startMonth, cInicio, 0, 0, 0).getTime()
    end = new Date(year, month, cFim, 23, 59, 59, 999).getTime()
  } else {
    start = new Date(year, month, cInicio, 0, 0, 0).getTime()
    end = new Date(year, month, cFim, 23, 59, 59, 999).getTime()
  }

  return { start, end }
}
