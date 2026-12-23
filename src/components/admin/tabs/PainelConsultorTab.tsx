// src/components/admin/tabs/PainelConsultorTab.tsx
// Aba Painel por Consultor com KPIs de alocação, gráfico de consumo, exportação de
// relatórios e sub-aba "Extrato de Horas" (editável por Admins — solicitação do Renato).

import React, { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MESES_NOME, ANOS_DISPONIVEIS, getCycleBoundsForContract } from '@/lib/date-cycles'
import { formatHoursBR } from '@/lib/format'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import {
  Loader2,
  Check,
  Layers,
  Download,
  FolderTree,
  Briefcase,
  Contact2,
  HelpCircle,
  History,
  BarChart3,
} from 'lucide-react'
import { Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { ConsultantExtractView, type ExtractRow } from '@/components/shared/ConsultantExtractView'
import { useAdmin } from '../AdminContext'

export default function PainelConsultorTab() {
  const {
    abrirModalEdicaoApontamento,
    allTimesheets,
    consultores,
    contratos,
    dataFimCustom,
    dataInicioCustom,
    excluirApontamentoAdmin,
    exportarPainelConsultor,
    isFinanceiro,
    loadingDash,
    modoDataFiltro,
    osList,
    resConsAno,
    resConsId,
    resConsMes,
    resumoConsultorData,
    setDataFimCustom,
    setDataInicioCustom,
    setModoDataFiltro,
    setResConsAno,
    setResConsId,
    setResConsMes,
  } = useAdmin()

  // Sub-aba interna do Painel por Consultor: Resumo (orçamento/alocações) ou Extrato de Horas (editável por Admin)
  const [subAbaConsultor, setSubAbaConsultor] = useState<'resumo' | 'extrato'>('resumo')

  // Filtra os apontamentos do consultor selecionado respeitando o ciclo/intervalo ativo
  const extratoLogs = useMemo(() => {
    if (!resConsId) return []
    return allTimesheets
      .filter((t) => {
        if (t.user_id !== resConsId) return false
        const startMs = new Date(t.start_at).getTime()
        if (modoDataFiltro === 'intervalo') {
          if (!dataInicioCustom || !dataFimCustom) return false
          const [iy, im, id] = dataInicioCustom.split('-').map(Number)
          const [fy, fm, fd] = dataFimCustom.split('-').map(Number)
          const ini = new Date(iy, im - 1, id, 0, 0, 0, 0).getTime()
          const fim = new Date(fy, fm - 1, fd, 23, 59, 59, 999).getTime()
          return startMs >= ini && startMs <= fim
        }
        const cObj = contratos.find((c) => c.id === t.contract_id)
        if (!cObj) return false
        const cb = getCycleBoundsForContract(cObj.ciclo_inicio, cObj.ciclo_fim, resConsMes, resConsAno)
        return startMs >= cb.start && startMs <= cb.end
      })
      .sort((a, b) => new Date(b.start_at).getTime() - new Date(a.start_at).getTime())
  }, [allTimesheets, resConsId, modoDataFiltro, dataInicioCustom, dataFimCustom, contratos, resConsMes, resConsAno])

  const extratoRows: ExtractRow[] = useMemo(() => {
    return extratoLogs.map((t) => {
      const cObj = contratos.find((c) => c.id === t.contract_id)
      const osObj = t.os_id ? osList.find((o) => o.id === t.os_id) : undefined
      return {
        id: t.id,
        start: new Date(t.start_at).getTime(),
        end: t.end_at ? new Date(t.end_at).getTime() : null,
        contractLabel: cObj ? `${cObj.codigo} - ${cObj.nome}` : 'Contrato não encontrado',
        osLabel: osObj ? `OS: ${osObj.codigo}${osObj.descricao ? ` - ${osObj.descricao}` : ''}` : undefined,
        activity: t.activity,
        notes: t.notes,
      }
    })
  }, [extratoLogs, contratos, osList])

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <div className="flex flex-col gap-4 border-b pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-bold tracking-tight text-blue-700 dark:text-blue-400 flex items-center gap-2">
              <Contact2 className="w-5 h-5 shrink-0" /> Painel por Consultor
              <span
                title="Acompanhe de perto as horas orçadas vs consumidas de um único consultor em todos os seus projetos."
                className="cursor-help"
              >
                <HelpCircle className="w-5 h-5 text-muted-foreground hover:text-blue-500 transition-colors" />
              </span>
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Acompanhe a performance orçamentária e a entrega de cada membro da equipe isoladamente.
            </p>
          </div>
          {resConsId && resumoConsultorData && (
            <div className="flex flex-wrap gap-2 shrink-0">
              <Button
                variant="outline"
                className="gap-1.5 text-green-700 dark:text-green-400 border-green-500/30 hover:bg-green-500/10 text-xs h-9"
                onClick={() => exportarPainelConsultor('detalhada')}
              >
                <Download className="w-3.5 h-3.5" /> Exportar Detalhada
              </Button>
              <Button
                className="gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs h-9 shadow-sm"
                onClick={() => exportarPainelConsultor('consolidada')}
              >
                <Layers className="w-3.5 h-3.5" /> Exportar Consolidada
              </Button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 bg-muted/30 p-2 rounded-xl border shadow-sm">
          <Select value={resConsId} onValueChange={setResConsId}>
            <SelectTrigger className="w-60 max-w-full h-9 bg-background font-bold text-primary">
              <SelectValue placeholder="Selecione o Consultor" />
            </SelectTrigger>
            <SelectContent>
              {consultores.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="hidden sm:block h-6 w-px bg-border mx-1"></div>
          <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg border">
            <Button
              size="sm"
              type="button"
              variant={modoDataFiltro === 'ciclo' ? 'default' : 'ghost'}
              onClick={() => setModoDataFiltro('ciclo')}
              className="h-7 text-xs px-2.5"
            >
              Por Ciclo
            </Button>
            <Button
              size="sm"
              type="button"
              variant={modoDataFiltro === 'intervalo' ? 'default' : 'ghost'}
              onClick={() => setModoDataFiltro('intervalo')}
              className="h-7 text-xs px-2.5"
            >
              Por Intervalo
            </Button>
          </div>

          {modoDataFiltro === 'ciclo' ? (
            <>
              <Select value={resConsMes} onValueChange={setResConsMes}>
                <SelectTrigger className="w-32 h-9 bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MESES_NOME.map((m, i) => (
                    <SelectItem key={i} value={i.toString()}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={resConsAno} onValueChange={setResConsAno}>
                <SelectTrigger className="w-24 h-9 bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ANOS_DISPONIVEIS.map((ano) => (
                    <SelectItem key={ano} value={ano}>
                      {ano}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 animate-in fade-in-50">
              <Input
                type="date"
                value={dataInicioCustom}
                onChange={(e) => setDataInicioCustom(e.target.value)}
                className="h-9 text-xs w-32 sm:w-40 px-2.5 font-mono bg-background shadow-xs"
              />
              <span className="text-xs text-muted-foreground font-medium">até</span>
              <Input
                type="date"
                value={dataFimCustom}
                onChange={(e) => setDataFimCustom(e.target.value)}
                className="h-9 text-xs w-32 sm:w-40 px-2.5 font-mono bg-background shadow-xs"
              />
            </div>
          )}
        </div>
      </div>

      {loadingDash ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : !resConsId ? (
        <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed rounded-xl bg-muted/10 text-muted-foreground">
          <Contact2 className="w-12 h-12 mb-3 text-muted-foreground/50" />
          <p className="font-medium">Selecione um consultor acima para visualizar seu painel.</p>
        </div>
      ) : !resumoConsultorData ? (
        <div className="text-center py-12">Nenhum dado encontrado para este consultor.</div>
      ) : (
        <>
          {/* Barra de sub-abas: Resumo vs. Extrato de Horas (solicitado pelo Renato) */}
          <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-xl border w-fit">
            <Button
              size="sm"
              type="button"
              variant={subAbaConsultor === 'resumo' ? 'default' : 'ghost'}
              onClick={() => setSubAbaConsultor('resumo')}
              className="h-8 text-xs px-3 gap-1.5"
            >
              <BarChart3 className="w-3.5 h-3.5" /> Alocações & Resumo
            </Button>
            <Button
              size="sm"
              type="button"
              variant={subAbaConsultor === 'extrato' ? 'default' : 'ghost'}
              onClick={() => setSubAbaConsultor('extrato')}
              className="h-8 text-xs px-3 gap-1.5"
            >
              <History className="w-3.5 h-3.5" /> Extrato de Horas
              <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px] font-mono">
                {extratoRows.length}
              </Badge>
            </Button>
          </div>

          {subAbaConsultor === 'extrato' ? (
            <ConsultantExtractView
              rows={extratoRows}
              onExportExcel={() => exportarPainelConsultor('detalhada')}
              canEdit={!isFinanceiro}
              onEdit={(id) => {
                const log = extratoLogs.find((l) => l.id === id)
                if (log) abrirModalEdicaoApontamento(log)
              }}
              onDelete={(id) => {
                excluirApontamentoAdmin(id)
              }}
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              {/* CARTÃO DE PERFIL E RESUMO DE SAÚDE (altura natural compacta) */}
              <div className="lg:col-span-4 flex flex-col gap-6 min-w-0">
                <Card className="shadow-sm border-blue-500/20 bg-blue-50/30 dark:bg-card overflow-hidden">
                  <div className="h-16 bg-linear-to-r from-blue-600 to-blue-400"></div>
                  <CardContent className="pt-0 relative px-6 pb-6">
                    <div className="flex justify-center -mt-10 mb-4">
                      {consultores.find((c) => c.id === resConsId)?.avatar_url ? (
                        <img
                          src={consultores.find((c) => c.id === resConsId)?.avatar_url}
                          alt="Avatar"
                          className="w-20 h-20 rounded-full border-4 border-background bg-blue-100 object-cover shadow-sm"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-full border-4 border-background bg-blue-100 flex items-center justify-center text-blue-700 text-2xl font-black shadow-sm">
                          {resumoConsultorData.iniciais}
                        </div>
                      )}
                    </div>
                    <div className="text-center space-y-1">
                      <h3 className="font-bold text-lg text-foreground">{resumoConsultorData.nome}</h3>
                      <Badge variant="outline" className="bg-background">
                        Consultor(a) Técnico
                      </Badge>
                    </div>

                    <div className="mt-8 space-y-4">
                      <div className="flex justify-between items-center text-sm border-b border-blue-200/50 dark:border-border pb-2">
                        <span className="text-blue-600/80 dark:text-blue-400 font-medium">
                          Budget Alocado
                        </span>
                        <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                          {formatHoursBR(resumoConsultorData.orcadoTotal)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm border-b border-blue-200/50 dark:border-border pb-2">
                        <span className="text-red-600/80 dark:text-red-400 font-medium">
                          Horas Consumidas
                        </span>
                        <span className="font-mono font-bold text-red-600 dark:text-red-400">
                          {formatHoursBR(resumoConsultorData.gastoTotal)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm bg-blue-600 text-white p-3 rounded-xl shadow-xs mt-2">
                        <span className="font-bold uppercase tracking-wider text-[11px]">
                          Saldo em Conta
                        </span>
                        <span className="font-mono font-black text-lg">
                          {formatHoursBR(resumoConsultorData.saldoTotal)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-sm">
                  <CardHeader className="pb-2 border-b">
                    <CardTitle className="text-xs uppercase text-muted-foreground">
                      Consumo do Orçamento
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col items-center justify-center py-5 relative h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={resumoConsultorData.pieData}
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={2}
                          dataKey="value"
                          stroke="none"
                        >
                          {resumoConsultorData.pieData.map((entry, index) => {
                            let color = '#e2e8f0'
                            if (entry.name === 'Gasto') color = '#ef4444'
                            if (entry.name === 'Saldo') color = '#3b82f6'
                            return <Cell key={`cell-${index}`} fill={color} />
                          })}
                        </Pie>
                        <RechartsTooltip
                          formatter={(v: number) => [formatHoursBR(v), '']}
                          contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                          wrapperStyle={{ zIndex: 100 }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute flex flex-col items-center justify-center pointer-events-none z-0">
                      <span className="text-[10px] uppercase font-bold text-muted-foreground">
                        Consumido
                      </span>
                      <span className="text-2xl font-black text-red-500">
                        {resumoConsultorData.percGasto.toFixed(0)}%
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* TABELA DE CONTRATOS DO CONSULTOR — trava na mesma altura da coluna esquerda com scroll interno */}
              <div className="lg:col-span-8 lg:relative lg:self-stretch min-h-105 min-w-0">
                <Card className="lg:absolute lg:inset-0 flex flex-col shadow-sm">
                  <CardHeader className="border-b pb-4 bg-muted/5 shrink-0">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Briefcase className="w-4 h-4" /> Alocações e Apontamentos neste Ciclo
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 flex-1 min-h-0 overflow-y-auto scrollbar-thin bg-muted/5">
                    {resumoConsultorData.contratosListados.length === 0 ? (
                      <div className="p-8 text-center text-muted-foreground text-xs border border-dashed rounded-xl bg-card">
                        Este consultor não possui horas alocadas ou consumidas neste período.
                      </div>
                    ) : (
                      <Accordion type="multiple" className="w-full space-y-3">
                        {resumoConsultorData.contratosListados.map((ct) => (
                          <AccordionItem
                            key={ct.id}
                            value={ct.id}
                            className="border rounded-xl bg-card overflow-hidden shadow-sm"
                          >
                            <AccordionTrigger className="px-4 py-3 hover:bg-muted/30 data-[state=open]:bg-muted/10 hover:no-underline">
                              <div className="flex flex-col md:flex-row md:items-center justify-between w-full text-left gap-4 pr-4">
                                <div>
                                  <p className="text-sm font-bold text-primary">
                                    {ct.codigo} - {ct.nome}
                                  </p>
                                  <p className="text-[10px] uppercase font-semibold text-muted-foreground mt-0.5">
                                    {ct.hasFechado
                                      ? 'PREÇO FECHADO (%)'
                                      : ct.tipo.replace(/_/g, ' ')}
                                  </p>
                                </div>
                                <div className="flex items-center gap-6 text-xs shrink-0">
                                  {modoDataFiltro === 'ciclo' && (
                                    <div className="text-right">
                                      <p className="text-[10px] text-muted-foreground uppercase">
                                        Orçado
                                      </p>
                                      <p className="font-mono font-bold">
                                        {ct.hasFechado ? `${ct.totalOrcado.toFixed(1).replace('.', ',')}%` : formatHoursBR(ct.totalOrcado)}
                                      </p>
                                    </div>
                                  )}
                                  <div className="text-right">
                                    <p className="text-[10px] text-muted-foreground uppercase">
                                      Consumido
                                    </p>
                                    <p className="font-mono font-bold text-red-500">
                                      {ct.hasFechado ? `${ct.totalGasto.toFixed(1).replace('.', ',')}%` : formatHoursBR(ct.totalGasto)}
                                    </p>
                                  </div>
                                  {modoDataFiltro === 'ciclo' && (
                                    <div className="text-right">
                                      <p className="text-[10px] text-muted-foreground uppercase">
                                        Saldo
                                      </p>
                                      <p
                                        className={`font-mono font-bold ${
                                          ct.hasFechado
                                            ? 100 - ct.totalOrcado - ct.totalGasto < 0
                                              ? 'text-red-500'
                                              : 'text-blue-600'
                                            : ct.totalOrcado - ct.totalGasto < 0
                                              ? 'text-red-500'
                                              : 'text-green-600'
                                        }`}
                                      >
                                        {ct.hasFechado
                                          ? (100 - ct.totalOrcado - ct.totalGasto).toFixed(1) + '%'
                                          : (ct.totalOrcado - ct.totalGasto).toFixed(2).replace('.', ',') + 'h'}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </AccordionTrigger>
                            <AccordionContent className="p-0 border-t bg-muted/5">
                              {ct.osGroups.map((osGroup: any) => (
                                <div key={osGroup.id} className="border-b last:border-0 border-dashed">
                                  {osGroup.id !== 'sem_os' && (
                                    <div className="bg-muted/10 px-4 py-2 border-b text-xs font-bold text-foreground/80 flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-2">
                                        <FolderTree className="w-3.5 h-3.5" />{' '}
                                        <span>
                                          OS: {osGroup.codigo}{' '}
                                          {osGroup.nome ? `- ${osGroup.nome}` : ''}
                                        </span>
                                      </div>
                                      <div className="flex gap-4 font-mono text-[10px] text-muted-foreground">
                                        {modoDataFiltro === 'ciclo' && (
                                          <span>
                                            Orç: {ct.hasFechado ? `${osGroup.totalOrcadoOs.toFixed(1).replace('.', ',')}%` : formatHoursBR(osGroup.totalOrcadoOs)}
                                          </span>
                                        )}
                                        <span>
                                          Gast:{' '}
                                          <span className="text-red-500 font-bold">
                                            {ct.hasFechado ? `${osGroup.totalGastoOs.toFixed(1).replace('.', ',')}%` : formatHoursBR(osGroup.totalGastoOs)}
                                          </span>
                                        </span>
                                      </div>
                                    </div>
                                  )}
                                  <div className="px-4 py-2 w-full overflow-x-auto">
                                    <table className="w-full text-xs text-left">
                                      <thead>
                                        <tr className="text-muted-foreground/70">
                                          <th className="pb-2 font-medium">Disciplina / Escopo</th>
                                          {modoDataFiltro === 'ciclo' && (
                                            <th className="pb-2 font-medium text-right w-20">
                                              Orçado
                                            </th>
                                          )}
                                          <th className="pb-2 font-medium text-right w-20">
                                            Consumido
                                          </th>
                                          {modoDataFiltro === 'ciclo' && (
                                            <th className="pb-2 font-medium text-right w-20">
                                              Saldo
                                            </th>
                                          )}
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y">
                                        {osGroup.atividades.map((ativ: any, idx: number) => (
                                          <tr
                                            key={idx}
                                            className={`border-t border-muted/50 transition-colors ${
                                              ativ.isFechado
                                                ? 'bg-green-500/5 hover:bg-green-500/10'
                                                : 'hover:bg-muted/20'
                                            }`}
                                          >
                                            <td
                                              className={`py-2.5 font-medium ${
                                                ativ.isFechado
                                                  ? 'text-green-700 flex items-center gap-1.5'
                                                  : ''
                                              }`}
                                            >
                                              {ativ.isFechado && <Check className="w-4 h-4" />}{' '}
                                              {ativ.nome}
                                            </td>
                                            {modoDataFiltro === 'ciclo' && (
                                              <td
                                                className={`py-2.5 text-right font-mono ${
                                                  ativ.isFechado
                                                    ? 'text-green-700'
                                                    : 'text-muted-foreground'
                                                }`}
                                              >
                                                {ativ.isFechado ? `${ativ.orcado.toFixed(1).replace('.', ',')}%` : formatHoursBR(ativ.orcado)}
                                              </td>
                                            )}
                                            <td
                                              className={`py-2.5 text-right font-mono font-bold ${
                                                ativ.isFechado ? 'text-primary' : 'text-red-500'
                                              }`}
                                            >
                                              {ativ.isFechado ? `${ativ.gasto.toFixed(1).replace('.', ',')}%` : formatHoursBR(ativ.gasto)}
                                            </td>
                                            {modoDataFiltro === 'ciclo' && (
                                              <td
                                                className={`py-2.5 text-right font-mono font-bold ${
                                                  ativ.isFechado
                                                    ? 'text-green-700'
                                                    : ativ.saldo < 0
                                                      ? 'text-red-500'
                                                      : 'text-green-600'
                                                }`}
                                              >
                                                {ativ.isFechado ? `${ativ.saldo.toFixed(1).replace('.', ',')}%` : formatHoursBR(ativ.saldo)}
                                              </td>
                                            )}
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              ))}
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
