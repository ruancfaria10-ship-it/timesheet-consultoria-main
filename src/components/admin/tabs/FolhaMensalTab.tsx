// src/components/admin/tabs/FolhaMensalTab.tsx
// Aba Folha (Mensal) com consolidação de pagamento da equipe, gráfico por consultor e edição rápida.

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { MESES_NOME, ANOS_DISPONIVEIS } from '@/lib/date-cycles'
import { Trash2, Loader2, Pencil, Save, Layers, Download, History, HelpCircle, ChevronRight, ArrowLeft } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from 'recharts'
import { CORES_GRAFICO } from '@/lib/timesheet-types'
import { useAdmin } from '../AdminContext'

export default function FolhaMensalTab() {
  const {
    abrirModalEdicaoApontamento,
    allTimesheets,
    consultores,
    contratos,
    dashAno,
    dashContratosSelecionados,
    dashData,
    dashFonte,
    dashMes,
    dashVisaoTipos,
    dataFimCustom,
    dataInicioCustom,
    drilldownConsultorId,
    drilldownContractId,
    excluirApontamentoAdmin,
    exportarExcel,
    exportarMatrizConsolidada,
    gestaoAtividade,
    gestaoAtividadesDisponiveis,
    gestaoContrato,
    gestaoData,
    gestaoFim,
    gestaoInicio,
    gestaoNotes,
    gestaoOs,
    isFinanceiro,
    isModalEdicaoOpen,
    isWithinCycle,
    loadingDash,
    modoDataFiltro,
    osList,
    renderFiltroContratosMultiplos,
    renderFiltroTiposContratoMultiplos,
    salvando,
    salvarApontamentoAdmin,
    setDashAno,
    setDashFonte,
    setDashMes,
    setDataFimCustom,
    setDataInicioCustom,
    setDrilldownConsultorId,
    setDrilldownContractId,
    setGestaoAtividade,
    setGestaoContrato,
    setGestaoData,
    setGestaoFim,
    setGestaoInicio,
    setGestaoNotes,
    setGestaoOs,
    setIsModalEdicaoOpen,
    setModoDataFiltro,
  } = useAdmin()

  return (
    (
          <Card className="border-t-4 border-t-blue-500 shadow-sm w-full h-full min-h-0 flex flex-col">
            <CardHeader className="bg-muted/10 border-b pb-4 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-4 w-full">
                <div><CardTitle className="text-lg flex items-center gap-2">Folha de Pagamento (Equipe) <span title="Nesta tela você visualiza as horas a serem pagas aos consultores. Clique na barra de um consultor no gráfico abaixo para ver ou editar os apontamentos detalhados dele neste mês." className="cursor-help"><HelpCircle className="w-4 h-4 text-muted-foreground hover:text-primary transition-colors" /></span></CardTitle><CardDescription>Acompanhe o volume a ser repassado, faturado horizontalmente por consultor.</CardDescription></div>
                <div className="flex gap-2">
                  <Button onClick={() => exportarExcel(false)} variant="outline" className="gap-1.5 text-green-700 border-green-500/30 hover:bg-green-500/10 text-xs h-8">
                    <Download className="w-3.5 h-3.5" /> Detalhada
                  </Button>
                  <Button onClick={exportarMatrizConsolidada} className="gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs h-8 shadow-sm">
                    <Layers className="w-3.5 h-3.5" /> Exportar Matriz Consolidada
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 mt-4 items-center bg-background p-2.5 rounded-lg border shadow-sm w-full">
                {renderFiltroTiposContratoMultiplos()}
                <Select value={dashFonte} onValueChange={setDashFonte}><SelectTrigger className="w-32 h-8 text-xs bg-muted/40"><SelectValue placeholder="Divisão" /></SelectTrigger><SelectContent><SelectItem value="todas">EC + ET</SelectItem><SelectItem value="EC">Apenas EC</SelectItem><SelectItem value="ET">Apenas ET</SelectItem></SelectContent></Select>
                <div className="w-44">{renderFiltroContratosMultiplos()}</div>
                {/* 🌟 ITEM 13: Opção para alternar entre Ciclo Mensal ou Intervalo Personalizado */}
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
                    <Select value={dashMes} onValueChange={setDashMes}>
                      <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{MESES_NOME.map((m, i) => <SelectItem key={i} value={i.toString()}>{m}</SelectItem>)}</SelectContent>
                    </Select>
                    <Select value={dashAno} onValueChange={setDashAno}>
                      <SelectTrigger className="w-20 h-8 text-xs"><SelectValue /></SelectTrigger>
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
            <CardContent className="pt-6 w-full flex-1 min-h-0 overflow-y-auto flex flex-col">
              {loadingDash ? (
                <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : dashData.consultoresPagamento.length === 0 ? (
                <div className="text-center text-muted-foreground text-xs py-12">Nenhum registro encontrado no ciclo para esse filtro.</div>
              ) : (
                <>
                  <div className={`w-full transition-all duration-300 ${drilldownConsultorId ? 'h-64 shrink-0' : 'flex-1'}`} style={{ minHeight: drilldownConsultorId ? undefined : 400 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={dashData.consultoresPagamento}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                        onClick={(state) => {
                          const clickedId = state?.activePayload?.[0]?.payload?.id;
                          if (clickedId) {
                            setDrilldownConsultorId(prev => {
                              if (prev === clickedId) return null;
                              setDrilldownContractId(null);
                              return clickedId;
                            });
                          }
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888822" />
                        <XAxis dataKey="nomeCurto" tickLine={false} axisLine={false} style={{fontSize: '11px'}} />
                        <YAxis tickLine={false} axisLine={false} style={{fontSize: '11px'}} tickFormatter={(v) => `${v}h`} />
                        <RechartsTooltip cursor={{fill: '#88888811'}} contentStyle={{borderRadius: '8px'}} wrapperStyle={{zIndex: 100}} formatter={(v: number) => [`${v} horas`, 'Trabalhado']} />
                        <Bar dataKey="valorGrafico" radius={[4, 4, 0, 0]} maxBarSize={55} cursor="pointer">
                          {dashData.consultoresPagamento.map((entry, index) => <Cell key={`cell-${index}`} fill={CORES_GRAFICO[index % CORES_GRAFICO.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* 🌟 DRILL-DOWN DETALHADO POR APONTAMENTO (FASE 3) */}
                  {drilldownConsultorId && (() => {
                    const consNome = consultores.find(c => c.id === drilldownConsultorId)?.nome || 'Consultor';
                    const logsDrilldown = allTimesheets.filter(t => {
                      if (t.user_id !== drilldownConsultorId) return false;
                      const cont = contratos.find(c => c.id === t.contract_id);
                      if (!cont) return false;
                      
                      if (!dashVisaoTipos.includes(cont.tipo)) return false;
                      if (dashFonte !== 'todas' && cont.fonte_pagamento !== dashFonte) return false;
                      if (dashContratosSelecionados.length > 0 && !dashContratosSelecionados.includes(cont.id)) return false;

                      return isWithinCycle(t.start_at, dashMes, dashAno, cont.ciclo_inicio, cont.ciclo_fim);
                    });

                    // --- NÍVEL 2: APONTAMENTOS DE UMA OS / CONTRATO ESPECÍFICO ---
                    if (drilldownContractId) {
                       const cIdExtracted = drilldownContractId.split('_')[0];
                       const osIdExtracted = drilldownContractId.includes('_') ? drilldownContractId.substring(drilldownContractId.indexOf('_') + 1) : null;
                       const contSelecionado = contratos.find(c => c.id === cIdExtracted);
                       
                       const logsDoContrato = logsDrilldown.filter(t => {
                           if (t.contract_id !== cIdExtracted) return false;
                           if (osIdExtracted) return t.os_id === osIdExtracted;
                           return !t.os_id || t.os_id === 'null';
                       });
                       logsDoContrato.sort((a,b) => new Date(b.start_at).getTime() - new Date(a.start_at).getTime());

                       return (
                          <div className="mt-6 border-t pt-4 animate-in slide-in-from-right-4">
                            <div className="flex justify-between items-center mb-3">
                              <h4 className="font-bold text-sm text-primary flex items-center gap-2">
                                <History className="w-4 h-4" /> Histórico: {contSelecionado?.codigo} ({consNome})
                              </h4>
                              <div className="flex gap-2">
                                 <Button variant="outline" size="sm" className="text-xs h-7" onClick={() => setDrilldownContractId(null)}>
                                   <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Voltar
                                 </Button>
                                 <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => { setDrilldownConsultorId(null); setDrilldownContractId(null); }}>
                                   Fechar ✕
                                 </Button>
                              </div>
                            </div>
                            <div className="border rounded-xl overflow-hidden bg-card max-h-80 overflow-y-auto w-full overflow-x-auto shadow-inner">
                              <table className="w-full min-w-max text-xs text-left">
                                <thead className="bg-muted/40 font-semibold text-muted-foreground sticky top-0">
                                  <tr>
                                    <th className="p-2.5 w-24">Data</th>
                                    <th className="p-2.5 w-28">Horário</th>
                                    <th className="p-2.5">Disciplina / Escopo</th>
                                    {contSelecionado?.tipo === 'continuado_com_os' && <th className="p-2.5 w-32">Ordem de Serviço</th>}
                                    <th className="p-2.5">Observação</th>
                                    <th className="p-2.5 text-right w-20">Tempo</th>
                                    {!isFinanceiro && <th className="p-2.5 text-center w-24">Ações</th>}
                                  </tr>
                                </thead>
                                <tbody className="divide-y">
                                  {logsDoContrato.length === 0 ? (
                                    <tr><td colSpan={contSelecionado?.tipo === 'continuado_com_os' ? 7 : 6} className="p-4 text-center text-muted-foreground">Nenhum apontamento neste contrato.</td></tr>
                                  ) : logsDoContrato.map((item) => {
                                     const s = new Date(item.start_at); 
                                     const e = item.end_at ? new Date(item.end_at) : new Date();
                                     const dur = (e.getTime() - s.getTime()) / 3600000;
                                     
                                     return (
                                       <tr key={item.id} className="hover:bg-muted/20">
                                         <td className="p-2.5 font-medium">{s.toLocaleDateString('pt-BR')}</td>
                                         <td className="p-2.5 text-muted-foreground">{s.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'})} - {e.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'})}</td>
                                         <td className="p-2.5 font-bold text-foreground">{item.activity}</td>
                                         {contSelecionado?.tipo === 'continuado_com_os' && (
                                           <td className="p-2.5 text-amber-600 dark:text-amber-500 font-bold text-[11px]">
                                             {item.os_id ? osList.find(o => o.id === item.os_id)?.codigo || '-' : '-'}
                                           </td>
                                         )}
                                         <td className="p-2.5 text-muted-foreground italic truncate max-w-50" title={item.notes || ''}>{item.notes || '-'}</td>
                                         <td className="p-2.5 text-right font-mono font-bold text-primary">{dur.toFixed(1)}h</td>
                                         {!isFinanceiro && (
                                           <td className="p-2.5 text-center">
                                              <div className="flex items-center justify-center gap-1">
                                                 <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-primary" onClick={() => abrirModalEdicaoApontamento(item)}><Pencil className="w-3 h-3" /></Button>
                                                 <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-red-500 hover:bg-red-500/10" onClick={() => excluirApontamentoAdmin(item.id)}><Trash2 className="w-3 h-3" /></Button>
                                              </div>
                                           </td>
                                         )}
                                       </tr>
                                     )
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                       );
                    }

                    // --- NÍVEL 1: CONSOLIDADO POR CONTRATO / OS (FASE 3) ---
                    const contratosMap = new Map<string, { id: string; codigo: string; nome: string; osCodigo: string; osDescricao: string; totalHoras: number }>();
                    logsDrilldown.forEach(t => {
                      const cont = contratos.find(c => c.id === t.contract_id);
                      if (!cont) return;
                      
                      const osObj = osList.find(o => o.id === t.os_id);
                      const key = t.os_id ? `${cont.id}_${t.os_id}` : cont.id;
                      
                      const duration = (new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()) / 3600000;
                      
                      if (!contratosMap.has(key)) {
                        contratosMap.set(key, { 
                          id: key,  // 🌟 CORREÇÃO: Passa a chave composta correta para o Nível 2
                          codigo: cont.codigo, 
                          nome: cont.nome, 
                          osCodigo: osObj ? osObj.codigo : '',
                          osDescricao: osObj ? osObj.descricao : '',
                          totalHoras: 0 
                        });
                      }
                      contratosMap.get(key)!.totalHoras += duration;
                    });

                    const listaConsolidada = Array.from(contratosMap.values()).sort((a, b) => b.totalHoras - a.totalHoras);

                    return (
                      <div className="mt-6 border-t pt-4 animate-in fade-in-50">
                        <div className="flex justify-between items-center mb-3">
                          <h4 className="font-bold text-sm text-primary flex items-center gap-2">
                            <History className="w-4 h-4" /> Consolidado do Mês: {consNome}
                          </h4>
                          <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => setDrilldownConsultorId(null)}>
                            Fechar Detalhamento ✕
                          </Button>
                        </div>
                        <div className="border rounded-xl overflow-hidden bg-card max-h-60 overflow-y-auto w-full overflow-x-auto shadow-inner">
                          <table className="w-full min-w-max text-xs text-left">
                            <thead className="bg-muted/40 font-semibold text-muted-foreground sticky top-0">
                              <tr>
                                <th className="p-2.5 w-32">Código</th>
                                <th className="p-2.5">Nome do Contrato / OS</th>
                                <th className="p-2.5 text-right w-28">Horas Totais</th>
                                <th className="p-2.5 w-12 text-center"></th>
                              </tr>
                            </thead>
                            <tbody className="divide-y">
                              {listaConsolidada.length === 0 ? (
                                <tr><td colSpan={4} className="p-4 text-center text-muted-foreground">Nenhum apontamento consolidado neste ciclo.</td></tr>
                              ) : listaConsolidada.map((item, idx) => (
                                <tr key={idx} className="hover:bg-muted/20 cursor-pointer transition-colors" onClick={() => setDrilldownContractId(item.id)}>
                                  <td className="p-2.5 font-bold text-primary font-mono flex flex-col gap-1">
                                    <span>{item.codigo}</span>
                                    {item.osCodigo && <span className="text-[9px] text-amber-600 dark:text-amber-500 font-bold uppercase bg-amber-500/10 px-1.5 py-0.5 rounded w-fit">OS: {item.osCodigo}</span>}
                                  </td>
                                  <td className="p-2.5 font-medium text-foreground">
                                    <span className="block truncate max-w-64">{item.nome}</span>
                                    {item.osDescricao && <span className="block text-[10px] text-muted-foreground truncate max-w-64 mt-0.5">{item.osDescricao}</span>}
                                  </td>
                                  <td className="p-2.5 text-right font-mono font-bold text-primary align-middle">{item.totalHoras.toFixed(1)}h</td>
                                  <td className="p-2.5 text-center text-muted-foreground align-middle"><ChevronRight className="w-4 h-4 mx-auto" /></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })()}

                  {/* MODAL DE EDIÇÃO RÁPIDA (FOLHA MENSAL) */}
                  <Dialog open={isModalEdicaoOpen} onOpenChange={setIsModalEdicaoOpen}>
                    <DialogContent className="max-h-[90vh] overflow-y-auto">
                      <DialogHeader><DialogTitle>Editar Apontamento</DialogTitle></DialogHeader>
                      <div className="space-y-4 pt-2 text-xs">
                        <div className="space-y-1.5">
                          <Label>Contrato</Label>
                          <Select value={gestaoContrato} onValueChange={(val) => { setGestaoContrato(val); setGestaoOs(''); setGestaoAtividade(''); }}>
                            <SelectTrigger className="h-9"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                            <SelectContent className="z-9999">{contratos.filter(c => c.status_ativo).map(c => <SelectItem key={c.id} value={c.id}>{c.codigo} - {c.nome}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        {contratos.find(c => c.id === gestaoContrato)?.tipo === 'continuado_com_os' && (
                          <div className="space-y-1.5">
                            <Label>Ordem de Serviço (OS)</Label>
                            <Select value={gestaoOs} onValueChange={(val) => { setGestaoOs(val); setGestaoAtividade(''); }}>
                              <SelectTrigger className="h-9 border-amber-500/30"><SelectValue placeholder="Selecione a OS..." /></SelectTrigger>
                              <SelectContent className="z-9999">
                                {osList.filter(o => o.contract_id === gestaoContrato).map(o => (
                                  <SelectItem key={o.id} value={o.id}>{o.codigo} - {o.descricao}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                        <div className="space-y-1.5">
                          <Label>Disciplina / Escopo</Label>
                          <Select value={gestaoAtividade} onValueChange={setGestaoAtividade} disabled={!gestaoContrato}>
                            <SelectTrigger className="h-9"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                            <SelectContent className="z-9999">{gestaoAtividadesDisponiveis.map((a: string) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2"><div className="space-y-1.5"><Label>Data</Label><Input type="date" value={gestaoData} onChange={e => setGestaoData(e.target.value)} className="h-9" /></div><div className="grid grid-cols-2 gap-2"><div className="space-y-1.5"><Label>Início</Label><Input type="time" value={gestaoInicio} onChange={e => setGestaoInicio(e.target.value)} className="h-9" /></div><div className="space-y-1.5"><Label>Fim</Label><Input type="time" value={gestaoFim} onChange={e => setGestaoFim(e.target.value)} className="h-9" /></div></div></div>
                        <div className="space-y-1.5"><Label>Observação</Label><Textarea value={gestaoNotes} onChange={e => setGestaoNotes(e.target.value)} rows={3} /></div>
                      </div>
                      <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsModalEdicaoOpen(false)}>Cancelar</Button>
                        <Button onClick={salvarApontamentoAdmin} disabled={salvando} className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm">
                          {salvando ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />} Salvar
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </>
              )}
            </CardContent>
          </Card>
        )
  )
}
