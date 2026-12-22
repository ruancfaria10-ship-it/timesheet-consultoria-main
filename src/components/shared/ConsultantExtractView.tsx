// src/components/shared/ConsultantExtractView.tsx
// Componente compartilhado que exibe o Extrato Consolidado do Período.
//
// Regra de segurança / negócio:
// - No painel do consultor (`src/routes/index.tsx`), `canEdit` DEVE ser `false`
//   (somente leitura — consultores não podem editar nem excluir pelo extrato).
// - Na Central de Comando (`PainelConsultorTab.tsx`), `canEdit={!isFinanceiro}`
//   libera os botões de editar e excluir para Admins (Renato, Diego e Ruan).

import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Download, History, Pencil, Trash2 } from 'lucide-react'

/** Linha normalizada de um apontamento exibida no Extrato. */
export type ExtractRow = {
  id: string
  start: number // epoch ms
  end: number | null // epoch ms
  contractLabel: string
  osLabel?: string
  activity: string
  notes?: string
}

type ConsultantExtractViewProps = {
  /** Lista de apontamentos já filtrados pelo período/ciclo desejado. */
  rows: ExtractRow[]
  /** Callback opcional para exportar a planilha Excel do período. */
  onExportExcel?: () => void
  /** Rótulo do botão de exportação (padrão: "EXPORTAR EXCEL"). */
  exportLabel?: string
  /**
   * Trava de segurança: `false` no painel do consultor (`index.tsx`);
   * `true` apenas para Admins na Central de Comando.
   */
  canEdit?: boolean
  /** Acionado ao clicar no ícone de lápis (apenas quando `canEdit` é `true`). */
  onEdit?: (id: string) => void
  /** Acionado ao clicar no ícone de lixeira (apenas quando `canEdit` é `true`). */
  onDelete?: (id: string) => void
}

/**
 * Tabela consolidada de apontamentos do período no padrão visual da Engeprice.
 */
export function ConsultantExtractView({
  rows,
  onExportExcel,
  exportLabel = 'EXPORTAR EXCEL',
  canEdit = false,
  onEdit,
  onDelete,
}: ConsultantExtractViewProps) {
  const totalHoras = rows.reduce((sum, e) => sum + ((e.end ?? Date.now()) - e.start), 0) / 3600000
  const colSpan = canEdit ? 7 : 6

  return (
    <Card className="shadow-sm border-primary/20 animate-in fade-in-50 w-full mt-4">
      <CardHeader className="bg-primary/5 border-b pb-4">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 w-full">
          <div>
            <CardTitle className="text-base flex items-center gap-2 text-primary">
              <History className="w-4 h-4" /> Extrato Consolidado do Período
            </CardTitle>
            <CardDescription>
              Relação detalhada de todos os apontamentos deste ciclo/intervalo ({rows.length}{' '}
              registros totalizando {totalHoras.toFixed(1)}h).
            </CardDescription>
          </div>
          {onExportExcel && (
            <Button
              onClick={onExportExcel}
              variant="outline"
              size="sm"
              className="h-8 text-[11px] bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 hover:bg-green-500/20 shrink-0"
            >
              <Download className="w-3.5 h-3.5 mr-1" /> {exportLabel}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-0 overflow-hidden w-full">
        <div className="w-full overflow-x-auto max-h-150 scrollbar-thin">
          <table className="w-full text-xs text-left min-w-175">
            <thead className="bg-muted/40 font-semibold text-muted-foreground sticky top-0 backdrop-blur-md shadow-xs">
              <tr>
                <th className="px-4 py-3 w-28">Data</th>
                <th className="px-4 py-3 w-48">Contrato / Projeto</th>
                <th className="px-4 py-3 w-56">Disciplina / Escopo</th>
                <th className="px-4 py-3 min-w-50">Observação</th>
                <th className="px-4 py-3 text-right w-32">Horário</th>
                <th className="px-4 py-3 text-right w-24">Total</th>
                {canEdit && <th className="px-4 py-3 text-right w-24">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={colSpan}
                    className="p-12 text-center text-muted-foreground border-dashed"
                  >
                    Nenhum apontamento registrado neste período.
                  </td>
                </tr>
              ) : (
                rows.map((e) => {
                  const s = new Date(e.start)
                  const end = e.end ? new Date(e.end) : new Date()
                  const dur = (end.getTime() - s.getTime()) / 3600000
                  return (
                    <tr key={e.id} className="hover:bg-muted/10 transition-colors">
                      <td className="px-4 py-3.5 font-medium whitespace-nowrap">
                        {s.toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-4 py-3.5">
                        <p
                          className="font-bold text-primary truncate max-w-62.5"
                          title={e.contractLabel}
                        >
                          {e.contractLabel}
                        </p>
                        {e.osLabel && (
                          <p
                            className="text-[10px] text-amber-600 dark:text-amber-500 font-bold uppercase mt-0.5 truncate max-w-62.5"
                            title={e.osLabel}
                          >
                            {e.osLabel}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-medium truncate max-w-62.5" title={e.activity}>
                        {e.activity}
                      </td>
                      <td
                        className="px-4 py-3.5 text-muted-foreground italic truncate max-w-75"
                        title={e.notes}
                      >
                        {e.notes || '-'}
                      </td>
                      <td className="px-4 py-3.5 text-right text-muted-foreground font-mono whitespace-nowrap">
                        {s.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} -{' '}
                        {end.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-foreground font-mono whitespace-nowrap">
                        {dur.toFixed(1)}h
                      </td>
                      {canEdit && (
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {onEdit && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10"
                                title="Editar apontamento"
                                onClick={() => onEdit(e.id)}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </Button>
                            )}
                            {onDelete && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"
                                title="Excluir apontamento"
                                onClick={() => onDelete(e.id)}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
