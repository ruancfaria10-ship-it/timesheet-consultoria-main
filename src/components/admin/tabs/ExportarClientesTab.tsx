// src/components/admin/tabs/ExportarClientesTab.tsx
// Aba Exportar Clientes com volume faturável por ciclo comercial e geração de planilha de cobrança.

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MESES_NOME, ANOS_DISPONIVEIS } from '@/lib/date-cycles'
import { Loader2, Download, Receipt, HelpCircle } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from 'recharts'
import { useAdmin } from '../AdminContext'

export default function ExportarClientesTab() {
  const {
    allTimesheets,
    consultores,
    contratos,
    dataFimCustom,
    dataInicioCustom,
    drilldownConsultorId,
    exportarExcel,
    fatAno,
    fatContratosSelecionados,
    fatData,
    fatFonte,
    fatMes,
    fatVisaoTipos,
    isWithinCycle,
    loadingDash,
    modoDataFiltro,
    renderFiltroContratosMultiplos,
    renderFiltroTiposContratoMultiplos,
    setDataFimCustom,
    setDataInicioCustom,
    setDrilldownConsultorId,
    setFatAno,
    setFatFonte,
    setFatMes,
    setModoDataFiltro,
  } = useAdmin()

  return (
    (
          <Card className="border-t-4 border-t-amber-600 shadow-sm w-full h-full min-h-0 flex flex-col">
            <CardHeader className="bg-amber-600/5 border-b pb-4 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-4 w-full">
                <div><CardTitle className="text-lg text-amber-700 flex items-center gap-2"><Receipt className="w-5 h-5"/> Extração de Horas (Cliente) <span title="Volume de horas prontas para repasse ao cliente, baseadas estritamente no ciclo de faturamento." className="cursor-help"><HelpCircle className="w-4 h-4 text-muted-foreground hover:text-amber-500 transition-colors" /></span></CardTitle><CardDescription>Volume comercial consolidado com base no calendário de faturamento acordado.</CardDescription></div>
                <Button onClick={() => exportarExcel(true)} className="gap-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs h-8"><Download className="w-4 h-4" /> Exportar Planilha de Cobrança</Button>
              </div>
              <div className="flex flex-wrap gap-3 mt-4 items-center bg-background p-2.5 rounded-lg border shadow-sm w-full">
                {renderFiltroTiposContratoMultiplos(true)}
                <Select value={fatFonte} onValueChange={setFatFonte}><SelectTrigger className="w-32 h-8 text-xs bg-muted/40"><SelectValue placeholder="Divisão" /></SelectTrigger><SelectContent><SelectItem value="todas">EC + ET</SelectItem><SelectItem value="EC">Apenas EC</SelectItem><SelectItem value="ET">Apenas ET</SelectItem></SelectContent></Select>
                <div className="w-44">{renderFiltroContratosMultiplos(true)}</div>
                {/* 🌟 ITEM 13: Opção para alternar entre Ciclo Mensal ou Intervalo Personalizado (Faturamento) */}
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
                    <Select value={fatMes} onValueChange={setFatMes}>
                      <SelectTrigger className="w-28 h-8 text-xs border-amber-500/50"><SelectValue /></SelectTrigger>
                      <SelectContent>{MESES_NOME.map((m, i) => <SelectItem key={i} value={i.toString()}>{m}</SelectItem>)}</SelectContent>
                    </Select>
                    <Select value={fatAno} onValueChange={setFatAno}>
                      <SelectTrigger className="w-20 h-8 text-xs border-amber-500/50"><SelectValue /></SelectTrigger>
                      <SelectContent>{ANOS_DISPONIVEIS.map((ano) => <SelectItem key={ano} value={ano}>{ano}</SelectItem>)}</SelectContent>
                    </Select>
                  </>
                ) : (
                  <div className="flex items-center gap-1.5 animate-in fade-in-50">
                    <Input 
                        type="date" 
                        value={dataInicioCustom} 
                        onChange={e => setDataInicioCustom(e.target.value)} 
                        className="h-9 text-xs w-32 sm:w-40 px-2.5 font-mono bg-background shadow-xs" 
                      />
                      <span className="text-xs text-muted-foreground font-medium">até</span>
                      <Input 
                        type="date" 
                        value={dataFimCustom} 
                        onChange={e => setDataFimCustom(e.target.value)} 
                        className="h-9 text-xs w-32 sm:w-40 px-2.5 font-mono bg-background shadow-xs" 
                      />
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-6 w-full flex-1 min-h-0 overflow-hidden flex flex-col">
              {loadingDash ? (
                <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-amber-600" /></div>
              ) : fatData.consultoresPagamento.length === 0 ? (
                <div className="text-center text-muted-foreground text-xs py-12">Nenhum registro faturável neste ciclo.</div>
              ) : (
                <>
                  <div className={`w-full transition-all duration-300 shrink-0 ${drilldownConsultorId ? 'h-56' : 'flex-1 min-h-80'}`}>
                    <ResponsiveContainer width="100%" height={drilldownConsultorId ? 224 : '100%'}>
                      <BarChart
                        data={fatData.consultoresPagamento}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                        onClick={(state) => {
                          const clickedId = state?.activePayload?.[0]?.payload?.id;
                          if (clickedId) {
                            setDrilldownConsultorId(prev => prev === clickedId ? null : clickedId);
                          }
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888822" />
                        <XAxis dataKey="nomeCurto" tickLine={false} axisLine={false} style={{fontSize: '11px'}} />
                        <YAxis tickLine={false} axisLine={false} style={{fontSize: '11px'}} tickFormatter={(v) => `${v}h`} />
                        <RechartsTooltip cursor={{fill: '#88888811'}} contentStyle={{borderRadius: '8px'}} wrapperStyle={{zIndex: 100}} formatter={(v: number) => [`${v} horas faturáveis`, 'Para Cliente']} />
                        <Bar dataKey="valorGrafico" radius={[4, 4, 0, 0]} maxBarSize={55} cursor="pointer">
                          {fatData.consultoresPagamento.map((entry, index) => <Cell key={`cell-${index}`} fill="#d97706" />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* 🌟 DRILL-DOWN CONSOLIDADO POR CONTRATO (FATURAMENTO CLIENTE) */}
                  {drilldownConsultorId && (() => {
                    const consNome = consultores.find(c => c.id === drilldownConsultorId)?.nome || 'Consultor';
                    const logsDrilldown = allTimesheets.filter(t => {
                      if (t.user_id !== drilldownConsultorId) return false;
                      const cont = contratos.find(c => c.id === t.contract_id);
                      if (!cont) return false;
                      
                      // Filtros vitais que estavam faltando no Drill-down:
                      if (!fatVisaoTipos.includes(cont.tipo)) return false;
                      if (fatFonte !== 'todas' && cont.fonte_pagamento !== fatFonte) return false;
                      if (fatContratosSelecionados.length > 0 && !fatContratosSelecionados.includes(cont.id)) return false;

                      return isWithinCycle(t.start_at, fatMes, fatAno, cont.ciclo_fat_inicio, cont.ciclo_fat_fim);
                    });

                    // Agrupamento consolidado por Contrato Mestre (Faturamento)
                    const contratosMap = new Map<string, { codigo: string; nome: string; totalHoras: number }>();

                    logsDrilldown.forEach(t => {
                      const cont = contratos.find(c => c.id === t.contract_id);
                      if (!cont) return;
                      
                      const duration = (new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()) / 3600000;
                      
                      if (!contratosMap.has(cont.id)) {
                        contratosMap.set(cont.id, {
                          codigo: cont.codigo,
                          nome: cont.nome,
                          totalHoras: 0
                        });
                      }
                      
                      const item = contratosMap.get(cont.id)!;
                      item.totalHoras += duration;
                    });

                    const listaConsolidada = Array.from(contratosMap.values()).sort((a, b) => b.totalHoras - a.totalHoras);

                    return (
                      <div className="mt-4 border-t pt-4 flex-1 min-h-0 flex flex-col animate-in fade-in-50">
                        <div className="flex justify-between items-center mb-3">
                          <h4 className="font-bold text-sm text-amber-700 dark:text-amber-500 flex items-center gap-2">
                            <Receipt className="w-4 h-4" /> Consolidado Comercial (Cliente): {consNome}
                          </h4>
                          <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => setDrilldownConsultorId(null)}>
                            Fechar Detalhamento ✕
                          </Button>
                        </div>
                        <div className="border rounded-xl overflow-hidden bg-card flex-1 min-h-0 w-full overflow-y-auto overflow-x-auto scrollbar-thin">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-muted/40 font-semibold text-muted-foreground sticky top-0">
                              <tr>
                                <th className="p-2.5 w-28">Código</th>
                                <th className="p-2.5">Nome do Contrato</th>
                                <th className="p-2.5 text-right w-36">Horas Faturáveis</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y">
                              {listaConsolidada.length === 0 ? (
                                <tr>
                                  <td colSpan={3} className="p-4 text-center text-muted-foreground">Nenhum apontamento comercial consolidado neste ciclo.</td>
                                </tr>
                              ) : listaConsolidada.map((item, idx) => (
                                <tr key={idx} className="hover:bg-muted/20">
                                  <td className="p-2.5 font-bold text-amber-700 dark:text-amber-500 font-mono">{item.codigo}</td>
                                  <td className="p-2.5 font-medium text-foreground">{item.nome}</td>
                                  <td className="p-2.5 text-right font-mono font-bold text-amber-600 dark:text-amber-400">{item.totalHoras.toFixed(2).replace('.', ',')}h</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })()}
                </>
              )}
            </CardContent>
          </Card>
        )
  )
}
