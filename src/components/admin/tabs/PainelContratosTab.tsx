// src/components/admin/tabs/PainelContratosTab.tsx
// Aba Painel dos Contratos (Saúde Financeira) com visão consolidada, histórico em ondas e ação Passar a Régua.

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { MESES_NOME, ANOS_DISPONIVEIS, getCycleBoundsForContract } from '@/lib/date-cycles'
import { Loader2, Check, Download, FolderTree, Briefcase, Users, Scissors, HelpCircle, Activity } from 'lucide-react'
import { XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, Legend } from 'recharts'
import { useAdmin } from '../AdminContext'

export default function PainelContratosTab() {
  const {
    allAlocacoes,
    allMedicoes,
    allTimesheets,
    calcularSaldosPassados,
    consultores,
    consultoresDashDisponiveis,
    contratos,
    contratosVisao,
    dashAno,
    dashConsultor,
    dashContratosSelecionados,
    dashData,
    dashFonte,
    dashMes,
    dashOs,
    dashVisaoTipos,
    dataFimCustom,
    dataInicioCustom,
    exportarMatrizGestao,
    getEffectiveBounds,
    getTetoBaseContrato,
    historicoOndasContratos,
    isAllocationInFilter,
    isFinanceiro,
    loadingDash,
    modoDataFiltro,
    ondasQtdMeses,
    osDashDisponiveis,
    osList,
    renderFiltroContratosMultiplos,
    renderFiltroTiposContratoMultiplos,
    setDashAno,
    setDashConsultor,
    setDashFonte,
    setDashMes,
    setDashOs,
    setDataFimCustom,
    setDataInicioCustom,
    setModoDataFiltro,
    setOndasQtdMeses,
  } = useAdmin()

  return (
    (
          <Card className="border-t-4 border-t-amber-500 shadow-sm min-h-125 w-full">
            <CardHeader className="bg-muted/10 border-b pb-4">
              <div className="flex flex-wrap items-center justify-between gap-4 w-full">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    Painel dos Contratos (Saúde Financeira)
                    <span title="Visão executiva da saúde de todos os contratos. O botão 'Passar a Régua' limpa as horas orçadas não utilizadas em meses passados." className="cursor-help"><HelpCircle className="w-4 h-4 text-muted-foreground hover:text-primary transition-colors" /></span>
                  </CardTitle>
                  <CardDescription>Visão geral de engenharia e custos dos contratos.</CardDescription>
                </div>
                <div className="flex gap-2">
                  {!isFinanceiro && (
                    <Button onClick={calcularSaldosPassados} variant="outline" className="gap-1.5 text-amber-600 border-amber-600/30 hover:bg-amber-600/10 text-xs h-8 shadow-sm">
                      <Scissors className="w-3.5 h-3.5" /> Passar a Régua (Liquidar)
                    </Button>
                  )}
                  <Button onClick={exportarMatrizGestao} className="gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs h-8 shadow-sm">
                    <Download className="w-3.5 h-3.5" /> Exportar Visão Executiva (3 Colunas)
                  </Button>
                </div>
              </div>
              <div className="flex flex-col gap-4 mt-6 w-full">
                <div className="flex items-center gap-4 bg-muted/30 p-2 rounded-md border w-fit">
                  <Label className="font-bold uppercase tracking-wider text-xs ml-2">Filtro de Modalidade:</Label>
                  {renderFiltroTiposContratoMultiplos()}
                </div>
                <div className="flex flex-wrap gap-3 p-4 bg-background border rounded-lg shadow-sm w-full">
                  <Select value={dashFonte} onValueChange={setDashFonte}><SelectTrigger className="w-32 h-9 text-xs bg-muted/40"><SelectValue placeholder="Divisão" /></SelectTrigger><SelectContent><SelectItem value="todas">EC + ET</SelectItem><SelectItem value="EC">Apenas EC</SelectItem><SelectItem value="ET">Apenas ET</SelectItem></SelectContent></Select>
                  <div className="w-44">{renderFiltroContratosMultiplos()}</div>
                  
                  {dashVisaoTipos.includes('continuado_com_os') && (
                    <Select value={dashOs} onValueChange={setDashOs}>
                      <SelectTrigger className="w-44 h-9"><SelectValue placeholder="Todas as OS" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas as OS</SelectItem>
                        {osDashDisponiveis.map(o => <SelectItem key={o.id} value={o.id}>{o.codigo}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )}
                  
                  <Select value={dashConsultor} onValueChange={setDashConsultor}>
                    <SelectTrigger className="w-44 h-9"><SelectValue placeholder="Equipe..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Toda a Equipe</SelectItem>
                      {consultoresDashDisponiveis.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                    </SelectContent>
                  </Select>

                  {/* 🌟 ITEM 13: Opção para alternar entre Ciclo Mensal ou Intervalo Personalizado (Contratos) */}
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
                        <SelectTrigger className="w-28 h-9 text-xs border-primary/50"><SelectValue /></SelectTrigger>
                        <SelectContent>{MESES_NOME.map((m, i) => <SelectItem key={i} value={i.toString()}>{m}</SelectItem>)}</SelectContent>
                      </Select>
                      <Select value={dashAno} onValueChange={setDashAno}>
                        <SelectTrigger className="w-20 h-9 text-xs border-primary/50"><SelectValue /></SelectTrigger>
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
              </div>
            </CardHeader>
            <CardContent className="pt-6 w-full">
              {loadingDash ? <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div> : (
                <div className="space-y-8">
                  {/* 🌟 ITENS 5 & 6: PAINEL EXECUTIVO CORPORATIVO — VISÃO GLOBAL (VIDA ÚTIL + CICLO) */}
                  {dashContratosSelecionados.length === 1 && (() => {
                    const cObj = contratos.find(c => c.id === dashContratosSelecionados[0]);
                    if (!cObj) return null;
                    
                    const isOverhead = cObj.tipo === 'overhead';

                    // 1. Teto Base do Contrato: usa teto_global_horas SE cadastrado; se <= 0, usa a Linha de Base (Matriz)
                    const tetoLinhaBase = getTetoBaseContrato(cObj.id);
                    const tetoContratoBase = Number(cObj.teto_global_horas > 0 ? cObj.teto_global_horas : tetoLinhaBase);

                    // 2. Total Alocado (Vida Útil) — soma TUDO (Fim da exceção de Overhead)
                    const totalAlocadoVida = (allAlocacoes || [])
                      .filter(a => a.contract_id === cObj.id && a.atividade !== 'Preço Fechado (Medição)')
                      .reduce((sum, a) => sum + Number(a.horas_disponiveis || 0), 0);

                    // 3. Indicadores da VIDA ÚTIL
                    const gastoVidaUtil = allTimesheets
                      .filter(t => t.contract_id === cObj.id)
                      .reduce((sum, t) => sum + ((new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()) / 3600000), 0);
                    
                    // Se tetoContratoBase for 0 (ex: Overhead sem teto fixo), usamos as alocações da vida como teto de referência
                    const tetoReferenciaVida = tetoContratoBase > 0 ? tetoContratoBase : totalAlocadoVida;
                    const saldoVidaUtil = tetoReferenciaVida - gastoVidaUtil;
                    const percVidaUtil = tetoReferenciaVida > 0 ? ((gastoVidaUtil / tetoReferenciaVida) * 100).toFixed(1) : '0.0';

                    // 4. CÁLCULO DO CICLO
                    const cycleBounds = getEffectiveBounds(cObj.ciclo_inicio, cObj.ciclo_fim, dashMes, dashAno);
                    const fTimesCiclo = allTimesheets.filter(t => t.contract_id === cObj.id && (dashOs !== 'todas' ? t.os_id === dashOs : true) && new Date(t.start_at).getTime() >= cycleBounds.start && new Date(t.start_at).getTime() <= cycleBounds.end);
                    const fAlocsCiclo = allAlocacoes.filter(a => a.contract_id === cObj.id && (dashOs !== 'todas' ? a.os_id === dashOs : true) && a.mes === dashMes && a.ano === dashAno);
                    
                    const gastoCiclo = fTimesCiclo.reduce((sum, t) => sum + ((new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()) / 3600000), 0);
                    
                    const orcadoCiclo = fAlocsCiclo
                        .filter(a => a.atividade !== 'Preço Fechado (Medição)')
                        .reduce((sum, a) => sum + Number(a.horas_disponiveis || 0), 0);

                    const saldoCiclo = orcadoCiclo - gastoCiclo;
                    const percCiclo = orcadoCiclo > 0 ? ((gastoCiclo / orcadoCiclo) * 100).toFixed(1) : '0.0';

                    return (
                      <div className="bg-linear-to-r from-blue-600/15 via-blue-600/5 to-transparent border border-blue-500/30 dark:border-blue-500/20 rounded-2xl p-6 mb-6 shadow-sm animate-in fade-in-50">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-border/60 pb-4 mb-5">
                          <div>
                            <Badge className="bg-blue-600 text-white hover:bg-blue-700 font-mono uppercase text-[10px] mb-1.5 shadow-xs border-none">
                              VISÃO GLOBAL
                            </Badge>
                            <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                              <span>Contrato: <span className="text-blue-600 dark:text-blue-400 font-mono">{cObj.codigo}</span></span>
                              <span className="text-muted-foreground font-normal text-sm">— {cObj.nome}</span>
                            </h3>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {isOverhead
                                ? "Contrato institucional do tipo Overhead (Sem controle de teto ou limite de horas)."
                                : (cObj.teto_global_horas > 0 
                                  ? "Teto Global fixado em cadastro de contrato." 
                                  : "Teto Global balizado pela última versão da Linha de Base (Matriz).")}
                            </p>
                          </div>

                          <div className="flex items-center gap-4 bg-background/60 dark:bg-muted/30 px-4 py-2.5 rounded-xl border border-blue-500/20 shadow-xs">
                            <div className="text-right">
                              <span className="text-[10px] text-muted-foreground uppercase block font-semibold">Avanço Vida Útil</span>
                              <span className="font-black text-blue-600 dark:text-blue-400 text-xl font-mono">
                                {isOverhead ? '100%' : `${percVidaUtil}%`}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* GRID EXECUTIVO DE 8 INDICADORES */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
                          {/* BLOCO VIDA ÚTIL */}
                          <div className="bg-background/50 dark:bg-muted/20 p-3 rounded-xl border border-border/40">
                            <span className="text-[10px] text-muted-foreground uppercase block font-semibold">Total Contrato (Base)</span>
                            <span className="font-bold text-foreground text-base font-mono mt-0.5 block">{tetoReferenciaVida.toFixed(2).replace('.', ',')}h</span>
                          </div>

                          <div className="bg-background/50 dark:bg-muted/20 p-3 rounded-xl border border-border/40">
                            <span className="text-[10px] text-muted-foreground uppercase block font-semibold">Total Alocado (Vida)</span>
                            <span className="font-bold text-blue-600 dark:text-blue-400 text-base font-mono mt-0.5 block">{totalAlocadoVida.toFixed(2).replace('.', ',')}h</span>
                          </div>

                          <div className="bg-red-500/5 p-3 rounded-xl border border-red-500/15">
                            <span className="text-[10px] text-red-600/80 dark:text-red-400 uppercase block font-semibold">Consumido (Vida Útil)</span>
                            <span className="font-bold text-red-600 dark:text-red-400 text-base font-mono mt-0.5 block">{gastoVidaUtil.toFixed(2).replace('.', ',')}h</span>
                          </div>

                          <div className="bg-green-500/5 p-3 rounded-xl border border-green-500/15">
                            <span className="text-[10px] text-green-700 dark:text-green-400 uppercase block font-semibold">Saldo (Vida Útil)</span>
                            <span className={`font-bold text-base font-mono mt-0.5 block ${saldoVidaUtil < 0 ? 'text-red-500' : 'text-green-600 dark:text-green-400'}`}>
                              {saldoVidaUtil.toFixed(2).replace('.', ',')}h
                            </span>
                          </div>

                          {/* BLOCO DO CICLO OU INTERVALO SELECIONADO */}
                          {modoDataFiltro === 'ciclo' ? (
                            <>
                              <div className="bg-muted/10 p-3 rounded-xl border border-border/30">
                                <span className="text-[10px] text-muted-foreground uppercase block font-semibold">Orçado no Ciclo</span>
                                <span className="font-bold text-foreground/90 text-base font-mono mt-0.5 block">{orcadoCiclo.toFixed(2).replace('.', ',')}h</span>
                              </div>

                              <div className="bg-muted/10 p-3 rounded-xl border border-border/30">
                                <span className="text-[10px] text-muted-foreground uppercase block font-semibold">Consumido no Ciclo</span>
                                <span className="font-bold text-blue-600 dark:text-blue-400 text-base font-mono mt-0.5 block">{gastoCiclo.toFixed(2).replace('.', ',')}h</span>
                              </div>

                              <div className="bg-muted/10 p-3 rounded-xl border border-border/30">
                                <span className="text-[10px] text-muted-foreground uppercase block font-semibold">Saldo no Ciclo (Mês)</span>
                                <span className={`font-bold text-base font-mono mt-0.5 block ${saldoCiclo < 0 ? 'text-red-500' : 'text-blue-600 dark:text-blue-400'}`}>
                                  {saldoCiclo.toFixed(2).replace('.', ',')}h
                                </span>
                              </div>

                              <div className="bg-blue-500/5 p-3 rounded-xl border border-blue-500/15">
                                <span className="text-[10px] text-blue-600/80 dark:text-blue-400 uppercase block font-semibold">Avanço no Ciclo (%)</span>
                                <span className="font-bold text-blue-600 dark:text-blue-400 text-base font-mono mt-0.5 block">{percCiclo}%</span>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="col-span-2 bg-muted/10 p-3 rounded-xl border border-border/30 flex flex-col justify-center">
                                <span className="text-[10px] text-muted-foreground uppercase block font-semibold">Consumido no Intervalo</span>
                                <span className="font-bold text-blue-600 dark:text-blue-400 text-xl font-mono mt-0.5 block">
                                  {gastoCiclo.toFixed(2).replace('.', ',')}h
                                </span>
                              </div>
                              <div className="col-span-2 bg-muted/10 p-3 rounded-xl border border-border/30 flex flex-col justify-center opacity-50">
                                <span className="text-[10px] text-muted-foreground uppercase block font-semibold">Orçamento e Saldo</span>
                                <span className="font-bold text-muted-foreground text-xs mt-0.5 block leading-tight">
                                  Métricas indisponíveis na visão por intervalo de dias customizado.
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center w-full">
                    <div className="space-y-4 w-full">
                      <div className="border p-4 rounded-xl bg-muted/10"><p className="text-[10px] font-bold text-muted-foreground uppercase">Budget Total Alocado</p><p className="text-3xl font-bold font-mono mt-0.5">{dashData.orcadoGlobal.toFixed(2).replace('.', ',')}h</p></div>
                      <div className="border p-4 rounded-xl bg-red-500/5 border-red-500/10"><p className="text-[10px] font-bold text-red-600 uppercase">Horas Consumidas</p><p className="text-3xl font-bold font-mono text-red-600 mt-0.5">{dashData.gastoGlobal.toFixed(2).replace('.', ',')}h</p></div>
                      <div className={`border p-4 rounded-xl ${dashData.saldoGlobal < 0 ? 'bg-red-500/10 border-red-500/20 text-red-600' : 'bg-green-500/5 border-green-500/10 text-green-600'}`}><p className="text-[10px] font-bold uppercase">Saldo em Conta</p><p className="text-3xl font-bold font-mono mt-0.5">{dashData.saldoGlobal.toFixed(2).replace('.', ',')}h</p></div>
                    </div>
                    <div className="h-80 w-full flex flex-col items-center justify-center relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={dashData.pieData} innerRadius={85} outerRadius={115} paddingAngle={4} dataKey="value" stroke="none">
                            {dashData.pieData.map((entry, index) => {
                              let color = "#e2e8f0"; 
                              if (entry.name === 'Consumido') color = "#ef4444"; 
                              if (entry.name === 'Saldo Restante') color = "#22c55e"; 
                              return <Cell key={`cell-${index}`} fill={color} />;
                            })}
                          </Pie>
                          <RechartsTooltip wrapperStyle={{zIndex: 100}} formatter={(v: number) => [`${v.toFixed(2).replace('.', ',')}h`, '']} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute text-center pointer-events-none z-0">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">Consumo</p>
                        <p className="text-2xl font-black text-primary mt-0.5">{dashData.percentualGlobal}%</p>
                      </div>
                    </div>
                  </div>

                  {/* 🌟 FASE 3: GRÁFICO DE ONDAS — HISTÓRICO CONSOLIDADO DE CONTRATOS (CONSUMIDO VS SALDO SALVO NA RÉGUA) */}
                  <Card className="shadow-sm border-amber-500/20 overflow-hidden">
                    <CardHeader className="bg-muted/20 border-b pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <CardTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                          <Activity className="w-4 h-4 text-amber-600" />
                          Histórico Consolidado em Ondas — Horas Consumidas vs. Saldo (Salvo na Régua)
                        </CardTitle>
                        <CardDescription className="text-xs mt-0.5">
                          Evolução mensal dos contratos filtrados acima. Os saldos liquidados no botão &ldquo;Passar a Régua&rdquo; ficam preservados neste histórico.
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Label className="text-[10px] font-bold uppercase text-muted-foreground">Janela Histórica:</Label>
                        <Select value={ondasQtdMeses} onValueChange={setOndasQtdMeses}>
                          <SelectTrigger className="w-36 h-8 text-xs font-bold bg-background border-amber-500/40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="3">Últimos 3 Ciclos</SelectItem>
                            <SelectItem value="6">Últimos 6 Ciclos</SelectItem>
                            <SelectItem value="12">Últimos 12 Ciclos</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardHeader>

                    <CardContent className="pt-6 space-y-6">
                      <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={historicoOndasContratos.serieMensal} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                            <defs>
                              <linearGradient id="ondaConsumido" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.45} />
                                <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                              </linearGradient>
                              <linearGradient id="ondaSaldo" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888822" />
                            <XAxis dataKey="name" tickLine={false} axisLine={false} style={{ fontSize: '11px', fontWeight: 700 }} />
                            <YAxis tickLine={false} axisLine={false} style={{ fontSize: '11px' }} tickFormatter={(v) => `${v}h`} />
                            <RechartsTooltip
                              cursor={{ stroke: '#88888844', strokeWidth: 1 }}
                              wrapperStyle={{ zIndex: 100, pointerEvents: 'none' }}
                              content={({ active, payload }) => {
                                if (!active || !payload || payload.length === 0) return null;
                                const row = payload[0].payload;
                                const list = row.breakdownConsultores || [];
                                const gridCls = list.length > 4 ? 'grid-cols-1 sm:grid-cols-2 min-w-[440px]' : 'grid-cols-1 min-w-72';

                                return (
                                  <div className="bg-card/95 backdrop-blur-md border shadow-2xl rounded-xl p-3.5 text-xs space-y-2.5">
                                    <div className="flex items-center justify-between gap-4 border-b pb-2">
                                      <span className="font-black text-sm text-foreground">{row.cicloCompleto}</span>
                                      <Badge variant="outline" className={`text-[10px] ${row.teveReguaNoCiclo ? 'bg-amber-500/10 text-amber-700 border-amber-500/30' : ''}`}>
                                        {row.teveReguaNoCiclo ? '✂️ Saldo Salvo (Régua Passada)' : 'Ciclo Regular'}
                                      </Badge>
                                    </div>

                                    <div className="grid grid-cols-3 gap-2 bg-muted/40 p-2 rounded-lg border text-center font-mono">
                                      <div>
                                        <span className="text-[9px] uppercase text-muted-foreground block font-sans">Orçado Orig.</span>
                                        <span className="font-bold text-foreground">{row.orcado}h</span>
                                      </div>
                                      <div>
                                        <span className="text-[9px] uppercase text-red-500 block font-sans">Consumido</span>
                                        <span className="font-bold text-red-600">{row.consumido}h</span>
                                      </div>
                                      <div>
                                        <span className="text-[9px] uppercase text-emerald-600 block font-sans">Saldo Ficou</span>
                                        <span className={`font-black ${row.saldoReal < 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                                          {row.saldoReal}h
                                        </span>
                                      </div>
                                    </div>

                                    {list.length > 0 && (
                                      <div className="space-y-1.5 pt-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                                          Saldo por Consultor neste Ciclo:
                                        </span>
                                        <div className={`grid gap-1.5 ${gridCls}`}>
                                          {list.map((c: any) => (
                                            <div key={c.id} className="flex items-center justify-between bg-muted/20 px-2.5 py-1.5 rounded border border-border/50">
                                              <span className="font-semibold truncate max-w-36">{c.nome.split(' ').slice(0, 2).join(' ')}</span>
                                              <div className="font-mono text-[10px] flex items-center gap-2 shrink-0">
                                                <span className="text-muted-foreground">Gasto: {c.gasto}h</span>
                                                <span className={`font-bold px-1.5 py-0.5 rounded ${c.saldo < 0 ? 'bg-red-500/10 text-red-600' : 'bg-emerald-500/10 text-emerald-700'}`}>
                                                  Saldo: {c.saldo > 0 ? `+${c.saldo}` : c.saldo}h
                                                </span>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                            <Area
                              type="monotone"
                              dataKey="consumido"
                              name="Horas Consumidas"
                              stroke="#ef4444"
                              strokeWidth={2.5}
                              fillOpacity={1}
                              fill="url(#ondaConsumido)"
                              dot={{ r: 3, fill: '#ef4444' }}
                            />
                            <Area
                              type="monotone"
                              dataKey="saldo"
                              name="Saldo Remanescente / Salvo na Régua"
                              stroke="#10b981"
                              strokeWidth={2.5}
                              fillOpacity={1}
                              fill="url(#ondaSaldo)"
                              dot={{ r: 3, fill: '#10b981' }}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>

                      {/* RESUMO ACUMULADO DO SALDO QUE FICOU DE CADA CONSULTOR NO PERÍODO DO GRÁFICO */}
                      {historicoOndasContratos.rankingSaldoConsultores.length > 0 && (
                        <div className="border-t pt-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                              <Scissors className="w-3.5 h-3.5 text-amber-600" />
                              Total de Saldo que Ficou por Consultor (Acumulado nos {ondasQtdMeses} Ciclos Exibidos)
                            </h4>
                            <span className="text-[11px] text-muted-foreground">
                              Soma de todas as sobras/déficits deixados por cada consultor nos contratos filtrados
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                            {historicoOndasContratos.rankingSaldoConsultores.map(cons => (
                              <div key={cons.id} className="p-3 rounded-xl border bg-muted/10 flex flex-col justify-between gap-2 hover:border-primary/30 transition-colors">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-xs text-foreground truncate" title={cons.nome}>{cons.nome}</span>
                                  <Badge
                                    variant="outline"
                                    className={`font-mono text-xs font-black shrink-0 ${
                                      cons.saldoTotal < 0
                                        ? 'bg-red-500/10 text-red-600 border-red-500/30'
                                        : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30'
                                    }`}
                                  >
                                    {cons.saldoTotal > 0 ? `+${cons.saldoTotal}h` : `${cons.saldoTotal}h`}
                                  </Badge>
                                </div>
                                <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground border-t border-dashed pt-1.5">
                                  <span>Orçado: {cons.orcadoTotal}h</span>
                                  <span>Gasto: {cons.gastoTotal}h</span>
                                </div>
                                {cons.saldoSalvoRegua !== 0 && (
                                  <div className="text-[10px] font-mono font-semibold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded w-fit">
                                    ✂️ Salvo na Régua: {cons.saldoSalvoRegua > 0 ? `+${cons.saldoSalvoRegua}h` : `${cons.saldoSalvoRegua}h`}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* 🌟 TABELA EXECUTIVA DE SAÚDE POR CONSULTOR (VIDA ÚTIL + CICLO) */}
                  {(dashContratosSelecionados.length === 1 || (dashOs !== 'todas' && dashOs !== '')) && dashConsultor === 'todos' && (
                     <Card className="shadow-sm border-border/80 dark:border-slate-800">
                        <CardHeader className="bg-muted/30 pb-3 border-b border-border/60">
                           <CardTitle className="text-sm flex items-center gap-2 text-foreground font-bold">
                             <Users className="w-4 h-4 text-primary" /> Equipe Alocada no Projeto {contratos.find(c=>c.id === dashContratosSelecionados[0])?.codigo} — Desempenho Completo
                           </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                           <div className="w-full overflow-x-auto">
                             <table className="w-full text-xs text-left min-w-190">
                                <thead className="bg-muted/40 text-[10px] uppercase text-muted-foreground font-semibold border-b">
                                   <tr>
                                      <th className="px-4 py-3">Engenheiro(a)</th>
                                      <th className="px-3 py-3 text-right">Teto Base (Vida)</th>
                                      <th className="px-3 py-3 text-right">Consumido (Vida)</th>
                                      <th className="px-3 py-3 text-right">Saldo (Vida)</th>
                                      <th className="px-3 py-3 text-right">% Avanço</th>
                                      {modoDataFiltro === 'ciclo' && <th className="px-3 py-3 text-right bg-muted/30">Orçado (Ciclo)</th>}
                                      <th className="px-3 py-3 text-right bg-muted/30">Consumido ({modoDataFiltro === 'ciclo' ? 'Ciclo' : 'Intervalo'})</th>
                                      {modoDataFiltro === 'ciclo' && <th className="px-4 py-3 text-right bg-muted/30">Saldo (Ciclo)</th>}
                                   </tr>
                                </thead>
                                <tbody className="divide-y divide-border/60">
                                   {(() => {
                                      const cid = dashContratosSelecionados.length === 1 ? dashContratosSelecionados[0] : osList.find(o => o.id === dashOs)?.contract_id;
                                      if(!cid) return null;
                                      const cObj = contratos.find(c => c.id === cid);
                                      if(!cObj) return null;
                                      const cb = getEffectiveBounds(cObj.ciclo_inicio, cObj.ciclo_fim, dashMes, dashAno);
                                      
                                      const fTimesCiclo = allTimesheets.filter(t => t.contract_id === cid && (dashOs !== 'todas' ? t.os_id === dashOs : true) && new Date(t.start_at).getTime() >= cb.start && new Date(t.start_at).getTime() <= cb.end);
                                      const fAlocsCiclo = allAlocacoes.filter(a => a.contract_id === cid && (dashOs !== 'todas' ? a.os_id === dashOs : true) && isAllocationInFilter(a));
                                      
                                      const now = new Date(); const currentDay = now.getDate(); let m = now.getMonth(); let y = now.getFullYear();
                                      if (cObj.ciclo_inicio > cObj.ciclo_fim && currentDay >= cObj.ciclo_inicio) { m = m === 11 ? 0 : m + 1; if (m === 0) y++; }
                                      const dM = parseInt(dashMes); const dA = parseInt(dashAno);
                                      const isPast = (dA < y) || (dA === y && dM < m);

                                      const rows = consultores.map(c => {
                                        const uTimesCiclo = fTimesCiclo.filter(t => t.user_id === c.id);
                                        const uAlocsCiclo = fAlocsCiclo.filter(a => a.user_id === c.id);
                                        
                                        const isFechado = cObj.tipo === 'fechado' || uAlocsCiclo.some(a => a.atividade === 'Preço Fechado (Medição)');
                                        
                                        // --- 1. INDICADORES DA VIDA ÚTIL DO CONSULTOR ---
                                        const uTetoBase = getTetoBaseContrato(cid, c.id, dashOs);
                                        const uGastoVida = allTimesheets
                                          .filter(t => t.user_id === c.id && t.contract_id === cid && (dashOs !== 'todas' ? t.os_id === dashOs : true))
                                          .reduce((sum, t) => sum + ((new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()) / 3600000), 0);

                                        // Se Teto Base for 0, usa as alocações da vida como teto de referência absoluto
                                        const totalAlocadoVidaCons = allAlocacoes
                                          .filter(a => a.user_id === c.id && a.contract_id === cid && (dashOs !== 'todas' ? a.os_id === dashOs : true) && a.atividade !== 'Preço Fechado (Medição)')
                                          .reduce((sum, a) => sum + Number(a.horas_disponiveis), 0);

                                        const tetoRefVidaCons = uTetoBase > 0 ? uTetoBase : totalAlocadoVidaCons;
                                        const uSaldoVida = tetoRefVidaCons - uGastoVida;
                                        const uPercVida = tetoRefVidaCons > 0 ? ((uGastoVida / tetoRefVidaCons) * 100).toFixed(1) : '0.0';

                                        // --- 2. INDICADORES DO CICLO SELECIONADO ---
                                        let uGastoCiclo = 0; let uOrcadoCiclo = 0;

                                        if (isFechado) {
                                            const pM = parseInt(dashMes); const pA = parseInt(dashAno);
                                            uOrcadoCiclo = allMedicoes.find(m => m.user_id === c.id && m.contract_id === cid && (dashOs !== 'todas' ? m.os_id === dashOs : true) && m.mes === dashMes && m.ano === dashAno)?.percentual || 0;
                                            uGastoCiclo = allMedicoes.filter(m => {
                                                if (m.user_id !== c.id || m.contract_id !== cid) return false;
                                                if (dashOs !== 'todas' && m.os_id !== dashOs) return false;
                                                const mA = parseInt(m.ano); const mM = parseInt(m.mes);
                                                return mA < pA || (mA === pA && mM < pM);
                                            }).reduce((sum, m) => sum + m.percentual, 0);
                                        } else {
                                            uGastoCiclo = uTimesCiclo.reduce((sum, t) => sum + (new Date(t.end_at!).getTime() - new Date(t.start_at).getTime()), 0) / 3600000;
                                            uOrcadoCiclo = uAlocsCiclo.filter(a => a.atividade !== 'Preço Fechado (Medição)').reduce((sum, a) => sum + Number(a.horas_disponiveis), 0);
                                        }
                                        
                                        // Esconde o consultor apenas se não tiver nenhum número (nem vida, nem ciclo)
                                        if (tetoRefVidaCons === 0 && uGastoVida === 0 && uOrcadoCiclo === 0 && uGastoCiclo === 0) return null;

                                        return (
                                          <tr key={c.id} className="hover:bg-muted/20 transition-colors font-mono">
                                            <td className="px-4 py-3 font-semibold font-sans text-foreground">{c.nome}</td>
                                            
                                            {/* VIDA ÚTIL COMPLETAMENTE LIMPA */}
                                            <td className="px-3 py-3 text-right text-foreground/80">{tetoRefVidaCons > 0 ? `${tetoRefVidaCons.toFixed(2).replace('.', ',')}h` : "0.0h"}</td>
                                            <td className="px-3 py-3 text-right text-red-600 font-bold">{uGastoVida.toFixed(2).replace('.', ',')}h</td>
                                            <td className={`px-3 py-3 text-right font-bold ${uSaldoVida < 0 ? 'text-red-500' : 'text-green-600'}`}>
                                              {`${uSaldoVida.toFixed(2).replace('.', ',')}h`}
                                            </td>
                                            <td className="px-3 py-3 text-right font-black text-primary">{`${uPercVida}%`}</td>

                                            {/* CICLO SELECIONADO */}
                                            {modoDataFiltro === 'ciclo' && (
                                              <td className="px-3 py-3 text-right text-muted-foreground bg-muted/10">{isFechado ? `${uOrcadoCiclo.toFixed(1)}%` : `${uOrcadoCiclo.toFixed(2).replace('.', ',')}h`}</td>
                                            )}
                                            <td className={`px-3 py-3 text-right font-bold bg-muted/10 ${isFechado ? 'text-primary' : 'text-red-500'}`}>{isFechado ? `${uGastoCiclo.toFixed(1)}%` : `${uGastoCiclo.toFixed(2).replace('.', ',')}h`}</td>
                                            {modoDataFiltro === 'ciclo' && (
                                              <td className={`px-4 py-3 text-right font-bold bg-muted/10 ${isFechado ? (100 - uOrcadoCiclo - uGastoCiclo < 0 ? 'text-red-500' : 'text-blue-600') : (uOrcadoCiclo - uGastoCiclo < 0 ? 'text-red-500' : 'text-blue-600')}`}>
                                                {isFechado ? `${(100 - uOrcadoCiclo - uGastoCiclo).toFixed(1)}%` : `${(uOrcadoCiclo - uGastoCiclo).toFixed(2).replace('.', ',')}h`}
                                              </td>
                                            )}
                                          </tr>
                                        );
                                      });
                                      return rows.every(r=>r===null) ? <tr><td colSpan={8} className="text-center py-6 text-muted-foreground text-xs font-sans">Nenhum consultor alocado na Linha de Base ou com apontamentos neste contrato.</td></tr> : rows;
                                   })()}
                                </tbody>
                             </table>
                           </div>
                        </CardContent>
                     </Card>
                  )}

                  {dashConsultor !== 'todos' && (
                     <Card className="shadow-sm border-blue-500/20">
                        <CardHeader className="bg-blue-500/5 pb-3">
                           <CardTitle className="text-sm flex items-center gap-2 text-blue-700">
                             <Briefcase className="w-4 h-4" /> Detalhamento de Atividades - {consultores.find(c=>c.id===dashConsultor)?.nome}
                           </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                           <table className="w-full text-sm text-left">
                              <thead className="bg-muted/30 text-[10px] uppercase text-muted-foreground">
                                 <tr>
                                    <th className="px-4 py-3">Contrato / Escopo de Atuação</th>
                                    <th className="px-4 py-3 text-right">Orçado</th>
                                    <th className="px-4 py-3 text-right">Gasto</th>
                                    <th className="px-4 py-3 text-right">Saldo</th>
                                 </tr>
                              </thead>
                              <tbody className="divide-y text-xs">
                                 {(() => {
                                    const uid = dashConsultor;
                                    let fTimes = allTimesheets.filter(t => t.user_id === uid && contratosVisao.some(cv => cv.id === t.contract_id));
                                    let fAlocs = allAlocacoes.filter(a => a.user_id === uid && isAllocationInFilter(a) && contratosVisao.some(cv => cv.id === a.contract_id));
                                    if (dashContratosSelecionados.length > 0) {
                                      fTimes = fTimes.filter(t => dashContratosSelecionados.includes(t.contract_id));
                                      fAlocs = fAlocs.filter(a => dashContratosSelecionados.includes(a.contract_id));
                                    }
                                    const now = new Date(); const currentDay = now.getDate(); let m = now.getMonth(); let y = now.getFullYear();
                                    const dM = parseInt(dashMes); const dA = parseInt(dashAno);

                                    const rows = fAlocs.map((a, idx) => {
                                      const cObj = contratos.find(c => c.id === a.contract_id);
                                      if (!cObj) return null;
                                      const cb = getCycleBoundsForContract(cObj.ciclo_inicio, cObj.ciclo_fim, dashMes, dashAno);
                                      
                                      let mm = m; let yy = y;
                                      if (cObj.ciclo_inicio > cObj.ciclo_fim && currentDay >= cObj.ciclo_inicio) { mm = mm === 11 ? 0 : mm + 1; if (mm === 0) yy++; }
                                      const cIsPast = (dA < yy) || (dA === yy && dM < mm);

                                      const osObj = osList.find(o => o.id === a.os_id);
                                      const isFechado = a.atividade === 'Preço Fechado (Medição)' || cObj.tipo === 'fechado';
                                      
                                      let orcado = 0; let gasto = 0; let isSuportes = false;

                                      if (isFechado) {
                                          const pM = parseInt(dashMes); const pA = parseInt(dashAno);
                                          orcado = allMedicoes.find(med => med.user_id === uid && med.contract_id === a.contract_id && (a.os_id ? med.os_id === a.os_id : true) && med.mes === dashMes && med.ano === dashAno)?.percentual || 0;
                                          gasto = allMedicoes.filter(med => {
                                              if (med.user_id !== uid || med.contract_id !== a.contract_id) return false;
                                              if (a.os_id && med.os_id !== a.os_id) return false;
                                              const mA = parseInt(med.ano); const mM = parseInt(med.mes);
                                              return mA < pA || (mA === pA && mM < pM);
                                          }).reduce((sum, med) => sum + med.percentual, 0);
                                      } else {
                                          let tAtiv = fTimes.filter(t => t.contract_id === a.contract_id && t.activity === a.atividade && new Date(t.start_at).getTime() >= cb.start && new Date(t.start_at).getTime() <= cb.end);
                                          if (a.os_id) tAtiv = tAtiv.filter(t => t.os_id === a.os_id);
                                          gasto = tAtiv.reduce((sum, t) => sum + (new Date(t.end_at!).getTime() - new Date(t.start_at).getTime()), 0) / 3600000;
                                          
                                          // 🌟 FASE 2/4: Puxa apenas as horas reais e ignora qualquer regra de chavinha de suporte/overhead
                                          orcado = Number(a.horas_disponiveis);
                                      }

                                      if (orcado === 0 && gasto === 0) return null;

                                      return { contrato: cObj.codigo, nomeContrato: cObj.nome, os: osObj?.codigo || '-', atividade: a.atividade, orcado, gasto, ilimitado: false, isFechado };
                                    });

                                    const validRows = rows.filter(r => r !== null);
                                    if(validRows.length === 0) return <tr><td colSpan={4} className="text-center py-6 text-muted-foreground text-xs">Sem atividades neste ciclo.</td></tr>;

                                    const agrupado = validRows.reduce((acc: any, row: any) => {
                                       const key = `${row.contrato}|${row.os}|${row.nomeContrato}`;
                                       if (!acc[key]) acc[key] = { contrato: row.contrato, nomeContrato: row.nomeContrato, os: row.os, itens: [] };
                                       acc[key].itens.push(row);
                                       return acc;
                                    }, {});

                                    return Object.values(agrupado).map((grupo: any, i) => (
                                       <React.Fragment key={i}>
                                          <tr className="bg-muted/30 border-y">
                                             <td colSpan={4} className="px-4 py-2.5">
                                                <div className="flex items-center gap-2">
                                                   <FolderTree className="w-4 h-4 text-blue-600" />
                                                   <span className="font-bold text-blue-700">{grupo.contrato}</span>
                                                   {grupo.os !== '-' && <span className="text-[10px] uppercase font-bold bg-blue-500/10 text-blue-700 px-1.5 py-0.5 rounded">OS: {grupo.os}</span>}
                                                   <span className="text-xs text-muted-foreground truncate max-w-44 ml-1">{grupo.nomeContrato}</span>
                                                </div>
                                             </td>
                                          </tr>
                                          {grupo.itens.map((item: any, j: number) => (
                                             <tr key={`${i}-${j}`} className={`hover:bg-muted/10 transition-colors border-l-2 border-l-transparent hover:border-l-blue-500 ${item.isFechado ? 'bg-green-500/5' : ''}`}>
                                                <td className={`px-4 py-2 pl-10 font-medium text-xs ${item.isFechado ? 'text-green-700 flex items-center gap-1.5' : 'text-foreground/80'}`}>
                                                   {item.isFechado && <Check className="w-3.5 h-3.5"/>}
                                                   {item.isFechado ? 'Medição de Avanço (%)' : item.atividade}
                                                </td>
                                                <td className="px-4 py-2 text-right font-mono text-muted-foreground">
                                                   {item.isFechado ? `${item.orcado.toFixed(1)}%` : `${item.orcado.toFixed(2).replace('.', ',')}h`}
                                                </td>
                                                <td className={`px-4 py-2 text-right font-mono font-bold ${item.isFechado ? 'text-primary' : 'text-red-500'}`}>
                                                   {item.isFechado ? `${item.gasto.toFixed(1)}%` : `${item.gasto.toFixed(2).replace('.', ',')}h`}
                                                </td>
                                                <td className={`px-4 py-2 text-right font-mono font-bold ${item.isFechado ? (100 - item.orcado - item.gasto < 0 ? 'text-red-500' : 'text-blue-600') : (item.orcado - item.gasto < 0 ? 'text-red-500' : 'text-blue-600')}`}>
                                                   {item.isFechado ? `${(100 - item.orcado - item.gasto).toFixed(1)}%` : `${(item.orcado - item.gasto).toFixed(2).replace('.', ',')}h`}
                                                </td>
                                             </tr>
                                          ))}
                                       </React.Fragment>
                                    ));
                                 })()}
                              </tbody>
                           </table>
                        </CardContent>
                     </Card>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )
  )
}
