// src/lib/format.ts
// Funções utilitárias de formatação de duração, horários, padrão brasileiro de
// horas (`1,25h`) e grade de 15 em 15 minutos com suporte seguro a `24:00`.

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

/**
 * Formata um valor numérico em horas no padrão brasileiro:
 * duas casas decimais e vírgula (ex.: `1.25` → `"1,25h"`, `0.5` → `"0,50h"`).
 * Também evita `-0,00h` quando há resíduos mínimos de ponto flutuante.
 */
export function formatHoursBR(hours: number, withSuffix = true): string {
  const safe = Number.isFinite(hours) ? hours : 0
  const normalized = Math.abs(safe) < 0.005 ? 0 : safe
  const formatted = normalized.toFixed(2).replace('.', ',')
  return withSuffix ? `${formatted}h` : formatted
}

/**
 * Verifica se o horário de término (`endMs`) corresponde exatamente à
 * meia-noite (`00:00:00`) do dia imediatamente seguinte ao início (`startMs`).
 * Usado para exibir e exportar `24:00` sem quebrar fórmulas do Excel.
 */
export function isEndAtMidnight(startMs: number, endMs: number): boolean {
  const s = new Date(startMs)
  const e = new Date(endMs)
  const nextMidnight = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1, 0, 0, 0, 0)
  return Math.abs(e.getTime() - nextMidnight.getTime()) < 60000
}

/**
 * Formata o horário de saída (`endMs`): exibe `"24:00"` quando o apontamento
 * termina exatamente na virada do dia (compatível com `24:00 - 23:30 = 0:30` no Excel).
 */
export function formatEndTimeBR(startMs: number, endMs: number): string {
  if (isEndAtMidnight(startMs, endMs)) return '24:00'
  return new Date(endMs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

/** Formata um intervalo de horários (`HH:MM - HH:MM` ou `23:30 - 24:00`). */
export function formatTimeRangeBR(startMs: number, endMs: number): string {
  return `${formatTime(startMs)} - ${formatEndTimeBR(startMs, endMs)}`
}

/** Slots de 15 em 15 minutos para horário de INÍCIO: `00:00` até `23:45`. */
export const TIME_SLOTS_START_15: string[] = Array.from({ length: 96 }, (_, i) => {
  const totalMin = i * 15
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
})

/** Slots de 15 em 15 minutos para horário de FIM: `00:15` até `24:00`. */
export const TIME_SLOTS_END_15: string[] = Array.from({ length: 96 }, (_, i) => {
  const totalMin = (i + 1) * 15
  if (totalMin === 1440) return '24:00'
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
})

/**
 * Arredonda um `Date` para o slot de 15 minutos mais próximo.
 * Útil para inicializar os seletores de Início e Fim de forma amigável.
 */
export function roundToNearest15Slot(date: Date, isEnd = false): string {
  const totalMin = Math.round((date.getHours() * 60 + date.getMinutes()) / 15) * 15
  if (isEnd) {
    if (totalMin >= 1440) return '24:00'
    if (totalMin <= 0) return '00:15'
  } else {
    if (totalMin >= 1440) return '23:45'
  }
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/**
 * Converte uma data `YYYY-MM-DD` e um slot `HH:MM` (incluindo `"24:00"`)
 * em timestamp local (epoch ms).
 *
 * Quando `slot === '24:00'`, o timestamp resultante é exatamente a meia-noite
 * do fim daquele dia (`d + 1` às `00:00:00`), permitindo calcular `23:30 → 24:00`
 * como exatamente `0,50h` pertencente ao dia selecionado.
 */
export function buildDateAndSlotTimestamp(dateStr: string, slot: string): number {
  const [y, m, d] = dateStr.split('-').map(Number)
  if (slot === '24:00') {
    return new Date(y, m - 1, d + 1, 0, 0, 0, 0).getTime()
  }
  const [hh, mm] = slot.split(':').map(Number)
  return new Date(y, m - 1, d, hh, mm, 0, 0).getTime()
}

/** Extrai os slots de início/fim de dois objetos `Date`, preservando `"24:00"`. */
export function extractTimeSlotFromDates(
  startDate: Date,
  endDate: Date,
): { startSlot: string; endSlot: string } {
  const pad = (n: number) => String(n).padStart(2, '0')
  const startSlot = `${pad(startDate.getHours())}:${pad(startDate.getMinutes())}`
  const endSlot = isEndAtMidnight(startDate.getTime(), endDate.getTime())
    ? '24:00'
    : `${pad(endDate.getHours())}:${pad(endDate.getMinutes())}`
  return { startSlot, endSlot }
}

export function toLocalInputValue(ts: number): string {
  const d = new Date(ts)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function fromLocalInputValue(v: string): number {
  return new Date(v).getTime()
}
