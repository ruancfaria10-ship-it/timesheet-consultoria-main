// src/components/admin/tabs/LogAlteracoesTab.tsx
// Aba Log de Rastreabilidade e Auditoria das ações executadas na Central de Comando,
// com filtros por Operador, Tipo de Ação, Busca por texto e Período (De / Até).

import React, { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ArrowRight, HelpCircle, Search, TerminalSquare, X } from 'lucide-react'
import { useAdmin } from '../AdminContext'

export default function LogAlteracoesTab() {
  const { logsAuditoria } = useAdmin()

  const [busca, setBusca] = useState('')
  const [operadorFiltro, setOperadorFiltro] = useState('todos')
  const [acaoFiltro, setAcaoFiltro] = useState('todas')
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')

  const operadores = useMemo(
    () => Array.from(new Set(logsAuditoria.map((l) => l.gestor_nome))).sort(),
    [logsAuditoria],
  )
  const acoes = useMemo(
    () => Array.from(new Set(logsAuditoria.map((l) => l.acao))).sort(),
    [logsAuditoria],
  )

  const logsFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    const iniMs = dataInicio ? new Date(`${dataInicio}T00:00:00`).getTime() : null
    const fimMs = dataFim ? new Date(`${dataFim}T23:59:59.999`).getTime() : null

    return logsAuditoria.filter((log) => {
      if (operadorFiltro !== 'todos' && log.gestor_nome !== operadorFiltro) return false
      if (acaoFiltro !== 'todas' && log.acao !== acaoFiltro) return false
      const ts = new Date(log.created_at).getTime()
      if (iniMs !== null && ts < iniMs) return false
      if (fimMs !== null && ts > fimMs) return false
      if (
        q &&
        !`${log.acao} ${log.detalhes} ${log.gestor_nome}`.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [logsAuditoria, busca, operadorFiltro, acaoFiltro, dataInicio, dataFim])

  const temFiltroAtivo =
    busca !== '' ||
    operadorFiltro !== 'todos' ||
    acaoFiltro !== 'todas' ||
    dataInicio !== '' ||
    dataFim !== ''

  const limparFiltros = () => {
    setBusca('')
    setOperadorFiltro('todos')
    setAcaoFiltro('todas')
    setDataInicio('')
    setDataFim('')
  }

  return (
    <Card className="border-t-4 border-t-slate-700 shadow-sm w-full h-full min-h-0 flex flex-col">
      <CardHeader className="bg-slate-500/5 border-b pb-4 shrink-0 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="text-xl flex items-center gap-2 text-foreground">
              <TerminalSquare className="w-5 h-5" /> Log de Rastreabilidade e Auditoria
              <span
                title="Registro automático das alterações estruturais e financeiras feitas por gestores no sistema."
                className="cursor-help"
              >
                <HelpCircle className="w-4 h-4 text-muted-foreground hover:text-foreground transition-colors" />
              </span>
            </CardTitle>
            <CardDescription className="mt-1">
              Feed visual detalhado das últimas ações críticas executadas na plataforma.
            </CardDescription>
          </div>
          <Badge variant="secondary" className="font-mono text-xs">
            {logsFiltrados.length} de {logsAuditoria.length} registro(s)
          </Badge>
        </div>

        {/* Barra de filtros */}
        <div className="flex flex-wrap items-center gap-2.5 bg-background/80 p-2.5 rounded-xl border">
          <div className="relative flex-1 min-w-48">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar contrato, consultor ou texto..."
              className="h-8 pl-8 text-xs"
            />
          </div>
          <Select value={operadorFiltro} onValueChange={setOperadorFiltro}>
            <SelectTrigger className="h-8 w-44 text-xs">
              <SelectValue placeholder="Operador" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os Operadores</SelectItem>
              {operadores.map((op) => (
                <SelectItem key={op} value={op}>
                  {op}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={acaoFiltro} onValueChange={setAcaoFiltro}>
            <SelectTrigger className="h-8 w-52 text-xs">
              <SelectValue placeholder="Tipo de Ação" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as Ações</SelectItem>
              {acoes.map((ac) => (
                <SelectItem key={ac} value={ac}>
                  {ac}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1.5">
            <Input
              type="date"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              className="h-8 w-36 text-xs font-mono"
              title="Data inicial"
            />
            <span className="text-[11px] text-muted-foreground">até</span>
            <Input
              type="date"
              value={dataFim}
              onChange={(e) => setDataFim(e.target.value)}
              className="h-8 w-36 text-xs font-mono"
              title="Data final"
            />
          </div>
          {temFiltroAtivo && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={limparFiltros}
              className="h-8 text-xs text-muted-foreground hover:text-foreground gap-1"
            >
              <X className="w-3.5 h-3.5" /> Limpar
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-6 w-full flex-1 overflow-y-auto">
        <div className="relative border-l-2 border-slate-500/30 ml-4 space-y-5 pb-8">
          {logsFiltrados.length === 0 ? (
            <p className="text-muted-foreground text-sm ml-6 italic">
              {logsAuditoria.length === 0
                ? 'Nenhum evento registrado ainda.'
                : 'Nenhum registro encontrado com os filtros aplicados.'}
            </p>
          ) : (
            logsFiltrados.map((log) => {
              const dataObj = new Date(log.created_at)
              return (
                <div key={log.id} className="relative ml-8">
                  <div className="absolute -left-10 top-1.5 h-5 w-5 rounded-full border-4 border-background bg-slate-600 shadow-xs"></div>
                  <div className="bg-card border rounded-xl p-4 shadow-xs hover:border-primary/40 transition-colors">
                    <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                      <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                        {log.acao}
                      </h4>
                      <div className="text-right shrink-0">
                        <span className="block text-[10px] uppercase font-bold text-muted-foreground">
                          {dataObj.toLocaleDateString('pt-BR')}
                        </span>
                        <span className="block text-xs font-mono text-foreground/70">
                          {dataObj.toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm text-foreground/90 leading-relaxed mt-1 break-words">
                      {(() => {
                        const matchEdicao = log.detalhes.match(/de \[(.*?)\] para \[(.*?)\]/)
                        if (matchEdicao) {
                          const partes = log.detalhes.split(/(de \[[^\]]*\] para \[[^\]]*\])/g)
                          return partes.map((parte, idx) => {
                            const m = parte.match(/de \[(.*?)\] para \[(.*?)\]/)
                            if (m) {
                              return (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1.5 mx-1 align-middle bg-muted/30 px-1.5 py-0.5 rounded-md border border-dashed"
                                >
                                  <span
                                    className="bg-red-500/10 text-red-600 dark:text-red-400 px-1.5 py-0.5 rounded text-[11px] line-through truncate max-w-40"
                                    title={m[1]}
                                  >
                                    {m[1] || 'vazio'}
                                  </span>
                                  <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
                                  <span
                                    className="bg-green-500/10 text-green-600 dark:text-green-400 px-1.5 py-0.5 rounded text-[11px] font-bold truncate max-w-40"
                                    title={m[2]}
                                  >
                                    {m[2] || 'vazio'}
                                  </span>
                                </span>
                              )
                            }
                            return (
                              <span key={idx} className="text-foreground/90">
                                {parte}
                              </span>
                            )
                          })
                        }

                        const text = log.detalhes
                        const coloredWords = text.split(
                          /(\b(?:criado|criada|gerado|gerada|excluído|excluída|apagado|apagada|inativo|ativo|renomeada|atualizado|atualizada)\b|"[^"]*"|\([^)]*\)|[A-Z]+-\d+)/i,
                        )

                        return coloredWords.map((word, i) => {
                          const wLower = word.toLowerCase()
                          if (['criado', 'criada', 'gerado', 'gerada', 'ativo'].includes(wLower))
                            return (
                              <span key={i} className="text-green-600 dark:text-green-400 font-bold">
                                {word}
                              </span>
                            )
                          if (
                            ['excluído', 'excluída', 'apagado', 'apagada', 'inativo'].includes(
                              wLower,
                            )
                          )
                            return (
                              <span
                                key={i}
                                className="text-red-600 dark:text-red-400 font-bold line-through ml-1 mr-1"
                              >
                                {word}
                              </span>
                            )
                          if (['renomeada', 'atualizado', 'atualizada'].includes(wLower))
                            return (
                              <span key={i} className="text-blue-600 dark:text-blue-400 font-bold">
                                {word}
                              </span>
                            )
                          if (
                            word.startsWith('"') ||
                            word.startsWith('(') ||
                            word.match(/^[A-Z]+-\d+$/)
                          )
                            return (
                              <span key={i} className="text-primary font-bold">
                                {word}
                              </span>
                            )
                          return (
                            <span key={i} className="text-foreground/90">
                              {word}
                            </span>
                          )
                        })
                      })()}
                    </div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground mt-3 bg-muted/40 w-fit px-2 py-1 rounded">
                      Operador: <span className="text-foreground">{log.gestor_nome}</span>
                    </p>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </CardContent>
    </Card>
  )
}
