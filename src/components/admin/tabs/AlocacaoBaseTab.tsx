// src/components/admin/tabs/AlocacaoBaseTab.tsx
// Aba de Linha de Base (matriz estrutural do contrato) e distribuição mensal de horas.

import React from 'react'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { MESES_NOME, ANOS_DISPONIVEIS } from '@/lib/date-cycles'
import { PlusCircle, ArrowRight, Trash2, Loader2, Save, CalendarDays, FolderTree, Briefcase, Clock, Users, HelpCircle } from 'lucide-react'
import { toast } from 'sonner'
import { useAdmin } from '../AdminContext'

export default function AlocacaoBaseTab() {
  const {
    addConsultorBase,
    allAlocacoes,
    allMedicoes,
    allTimesheets,
    alocAno,
    alocMes,
    alocacaoOsId,
    alocacoes,
    baseItems,
    baseVersions,
    carregandoAlocacoes,
    carregarAlocacoesMensais,
    consultores,
    contratoAtivo,
    contratoSelecionadoObj,
    contratos,
    currentBase,
    isComOsType,
    isOverheadType,
    isSemOsType,
    medicoesInput,
    moverAtividadeBase,
    mudarVersaoBase,
    osList,
    removeAtividadeBase,
    salvando,
    salvarAlocacoesNoBanco,
    salvarLinhaBase,
    setAlocAno,
    setAlocMes,
    setAlocacaoOsId,
    setAlocacoes,
    setBaseItems,
    setConsultorBaseParaRemover,
    setContratoAtivo,
    setMedicoesInput,
    setPaletteOpen,
    setPaletteTargetUserId,
    setViewAlocacao,
    updateAtivMensal,
    updateHorasMensal,
    updateTetoBase,
    updateTipoPagamentoBase,
    viewAlocacao,
  } = useAdmin()

  return (
    (
          <div className="flex flex-col h-full w-full gap-6 min-h-0">
            <div className="shrink-0 bg-linear-to-r from-primary/10 via-primary/5 to-transparent border border-primary/20 rounded-2xl p-6 flex flex-col md:flex-row gap-6 items-start md:items-center justify-between shadow-sm w-full">
              <div>
                <h2 className="text-2xl font-black text-primary tracking-tight flex items-center gap-2">
                  <Clock className="w-6 h-6" /> Gestão de Alocações
                  <span title="Crie a Matriz definindo o teto de horas na Linha de Base e distribua as horas de cada consultor por disciplina na Distribuição Mensal." className="cursor-help"><HelpCircle className="w-5 h-5 text-muted-foreground hover:text-primary transition-colors" /></span>
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Defina a matriz estrutural do contrato (Linha de Base) e gerencie a distribuição de horas mensais.
                </p>
              </div>
              
              <div className="flex bg-muted/50 p-1 rounded-lg border shadow-inner">
                <Button 
                  variant={viewAlocacao === 'baseline' ? 'default' : 'ghost'} 
                  size="sm" 
                  onClick={() => setViewAlocacao('baseline')}
                  className="rounded-md font-bold"
                >
                  <FolderTree className="w-4 h-4 mr-1.5" /> Linha de Base (Matriz)
                </Button>
                <Button 
                  variant={viewAlocacao === 'mensal' ? 'default' : 'ghost'} 
                  size="sm" 
                  onClick={() => setViewAlocacao('mensal')}
                  className="rounded-md font-bold"
                >
                  <CalendarDays className="w-4 h-4 mr-1.5" /> Distribuição Mensal
                </Button>
              </div>
            </div>

            {/* 🌟 LAYOUT DINÂMICO INTELIGENTE - ALOCAÇÕES */}
            <div className={`w-full flex-1 min-h-0 flex gap-6 items-stretch ${viewAlocacao === 'baseline' ? 'flex-col lg:flex-row' : 'flex-col'}`}>
              
              {/* COLUNA ESQUERDA (Ou Topo na Distribuição) */}
              <div className={`${viewAlocacao === 'baseline' ? 'w-full lg:w-[320px] xl:w-90 shrink flex flex-col gap-4 h-full min-h-0' : 'w-full shrink-0'}`}>
                
                {/* 1. SELETOR DE PROJETO */}
                <Card className={`shadow-sm ${viewAlocacao === 'mensal' ? 'border-primary/20 bg-primary/5' : ''}`}>
                  <CardHeader className="pb-3 pt-4"><CardTitle className="text-sm flex items-center gap-2"><Briefcase className="w-4 h-4"/> Projeto Mestre</CardTitle></CardHeader>
                  <CardContent className={viewAlocacao === 'mensal' ? 'flex flex-col md:flex-row items-start md:items-center gap-4' : 'flex flex-col'}>
                    <div className="flex-1 w-full min-w-62.5">
                      <Select value={contratoAtivo} onValueChange={(val) => { setContratoAtivo(val); setAlocacoes({}); setBaseItems({}); }}>
                        <SelectTrigger className={`w-full ${viewAlocacao === 'mensal' ? 'h-10 bg-background' : ''}`}><SelectValue placeholder="Escolha o contrato..." /></SelectTrigger>
                        <SelectContent>{contratos.filter(c => c.status_ativo).map(c => <SelectItem key={c.id} value={c.id}>{c.codigo} - {c.nome}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    
                    {contratoSelecionadoObj?.tipo === 'continuado_com_os' && (
                      <div className={`w-full ${viewAlocacao === 'mensal' ? 'flex-1 min-w-62.5' : 'mt-4'}`}>
                        {viewAlocacao === 'baseline' && <Label className="text-xs font-bold text-amber-700 mb-2 block">Ordem de Serviço (Subnível)</Label>}
                        {osList.filter(o => o.contract_id === contratoAtivo).length === 0 ? (
                           <p className="text-[10px] text-amber-800 font-bold bg-amber-500/20 p-2 rounded">Nenhuma OS cadastrada.</p>
                        ) : (
                          <Select value={alocacaoOsId} onValueChange={setAlocacaoOsId}>
                            <SelectTrigger className={`bg-background border-amber-500/30 ${viewAlocacao === 'mensal' ? 'h-10' : 'text-xs'}`}><SelectValue placeholder="Selecione a OS..."/></SelectTrigger>
                            <SelectContent>
                              {osList.filter(o => o.contract_id === contratoAtivo && o.status_ativa !== false).map(o => (
                                <SelectItem key={o.id} value={o.id}><span className="font-bold">{o.codigo}</span> {o.descricao ? `- ${o.descricao}` : ''}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    )}

                    
                  </CardContent>
                </Card>
                
                {/* SÓ MOSTRA NO MODO LINHA DE BASE */}
                {viewAlocacao === 'baseline' && (
                  <>
                    <Card className={`shadow-sm flex flex-col flex-1 min-h-0 ${(!contratoAtivo || (isComOsType && !alocacaoOsId)) ? 'opacity-40 pointer-events-none' : ''}`}>
                      <CardHeader className="pb-3 pt-4 shrink-0">
                         <CardTitle className="text-sm text-foreground flex items-center gap-2">
                            <Users className="w-4 h-4 text-primary" /> Adicionar à Matriz
                         </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-1.5 flex-1 overflow-y-auto p-3 bg-muted/10 min-h-0">
                        {consultores.map(user => {
                          const jaAlocado = !!baseItems[user.id];
                          return (
                            <div 
                              key={user.id} 
                              onClick={async () => {
                                 if (!jaAlocado) {
                                    const isDynamic = isSemOsType || isOverheadType;
                                    const targetOsId = alocacaoOsId === 'global' ? null : (alocacaoOsId || null);
                                    addConsultorBase(user.id);
                                    if (isDynamic) {
                                      await supabase.from('alocacoes').insert([{ user_id: user.id, contract_id: contratoAtivo, os_id: targetOsId, horas_disponiveis: 0, atividade: 'Sem atividade específica', mes: alocMes, ano: alocAno }]);
                                      toast.success(`${user.nome} adicionado à Matriz e alocado no mês atual!`);
                                      carregarAlocacoesMensais(contratoAtivo, targetOsId); 
                                    }
                                 }
                              }} 
                              className={`p-2.5 rounded-lg border text-xs flex justify-between items-center transition-colors ${jaAlocado ? 'bg-background opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-primary hover:bg-primary/5 bg-card shadow-xs'}`}
                            >
                              <span className="font-semibold">{user.nome}</span><ArrowRight className="w-3.5 h-3.5 text-muted-foreground" />
                            </div>
                          )
                        })}
                      </CardContent>
                    </Card>

                    
                  </>
                )}
              </div>
              
              {/* COLUNA DIREITA (Ou Conteúdo Inferior na Distribuição) */}
              <div className="flex-1 w-full h-full min-h-0 flex flex-col">
                
                {/* --- MODO LINHA DE BASE --- */}
                {viewAlocacao === 'baseline' && (
                  <Card className="flex flex-col w-full h-full border-primary/20 shadow-md">
                    <CardHeader className="flex flex-row items-start justify-between border-b pb-4 bg-primary/5 shrink-0">
                      <div>
                        <CardTitle className="text-base flex items-center gap-2 text-primary font-bold">
                           <FolderTree className="w-5 h-5" /> Linha de Base (Matriz do Projeto)
                        </CardTitle>
                        {isComOsType && alocacaoOsId && <CardDescription className="text-amber-700 font-bold mt-1.5 uppercase tracking-wider text-[10px] bg-amber-500/10 inline-block px-2 py-0.5 rounded border border-amber-500/20">OS: {osList.find(o => o.id === alocacaoOsId)?.codigo}</CardDescription>}
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        {baseVersions.length > 0 && (
                          <div className="flex items-center gap-2 bg-background p-1 rounded-lg border shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground pl-2">Versão:</span>
                            <Select value={currentBase?.id} onValueChange={mudarVersaoBase}>
                              <SelectTrigger className="h-7 w-28 text-xs font-mono bg-transparent border-none focus:ring-0">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {baseVersions.map((b, i) => (
                                  <SelectItem key={b.id} value={b.id}>v{b.versao} {i === 0 ? '(Atual)' : ''}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                        <div className="flex gap-2">
                          <Button variant="outline" onClick={() => { setPaletteTargetUserId('none'); setPaletteOpen(true); }} className="gap-2 h-9 border-primary/40 text-primary hover:bg-primary/10">
                            <FolderTree className="w-4 h-4"/> Gerenciar Atividades
                          </Button>
                          {(contratoAtivo && currentBase?.id === baseVersions[0]?.id) && (
                            <Button onClick={salvarLinhaBase} disabled={salvando} className="gap-2 h-9 shadow-sm bg-primary text-white"><Save className="w-4 h-4" /> Salvar Matriz</Button>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-0 overflow-y-auto w-full bg-muted/10 flex-1 min-h-0">
                      <div className="p-6 space-y-5">
                        {carregandoAlocacoes ? (
                          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
                        ) : Object.values(baseItems).length === 0 ? (
                           <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-20 border-2 border-dashed rounded-xl bg-card">
                             <FolderTree className="w-12 h-12 mb-3 text-muted-foreground/30" />
                             <p className="font-semibold text-sm">Matriz Vazia</p>
                             <p className="text-xs mt-1">Adicione consultores no menu lateral para construir a equipe.</p>
                           </div>
                        ) : (
                          Object.values(baseItems).map(item => {
                            const cNome = consultores.find(c => c.id === item.user_id)?.nome;
                            const isFechado = item.tipo_pagamento === 'fechado';
                            const isUltimaVersao = currentBase?.id === baseVersions[0]?.id;
                            
                            const idOsValido = alocacaoOsId === 'global' ? null : (alocacaoOsId || null);
                            const gastoVidaH = allTimesheets.filter(t => t.user_id === item.user_id && t.contract_id === contratoAtivo && (idOsValido ? t.os_id === idOsValido : true)).reduce((sum, t) => sum + (new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()), 0) / 3600000;
                            const saldoH = item.horas_teto - gastoVidaH;
                            
                            return (
                              <div key={item.user_id} className={`border rounded-xl p-5 shadow-sm w-full transition-all ${isUltimaVersao ? 'hover:border-primary/40' : 'opacity-80 pointer-events-none grayscale'} ${isFechado ? 'bg-amber-500/5 border-amber-500/20' : 'bg-card'}`}>
                                <div className={`flex flex-col md:flex-row md:justify-between md:items-center gap-4 ${(!isSemOsType && !isFechado && !isOverheadType) ? 'border-b border-border/60 pb-4 mb-4' : ''}`}>
                                  <div>
                                      <h4 className="font-black text-base text-foreground mb-2">{cNome}</h4>
                                      {(!isFechado) ? (
                                        <div className="flex items-center gap-3 text-[10px] uppercase tracking-wider font-mono bg-muted/40 p-1.5 rounded-lg border w-fit">
                                          <span className="text-primary font-bold px-2">Consumido: {gastoVidaH.toFixed(2).replace('.', ',')}h</span>
                                          <span className={`${saldoH < 0 ? 'bg-red-500 text-white' : 'bg-green-600 text-white'} px-2 py-0.5 rounded shadow-xs font-bold`}>Saldo Base: {saldoH.toFixed(2).replace('.', ',')}h</span>
                                        </div>
                                      ) : (
                                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Definições da Matriz</p>
                                      )}
                                      
                                      <div className="mt-3 flex items-center gap-2">
                                        <Select value={item.tipo_pagamento || 'horas'} onValueChange={(val: 'horas' | 'fechado') => updateTipoPagamentoBase(item.user_id, val)}>
                                          <SelectTrigger className="h-8 w-48 text-xs font-bold shadow-xs bg-background border-primary/20 hover:border-primary/50">
                                            <SelectValue />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="horas">⏳ Medição em Horas</SelectItem>
                                            {(!isSemOsType && !isOverheadType) && (
                                              <SelectItem value="fechado">🎯 Preço Fechado (%)</SelectItem>
                                            )}
                                          </SelectContent>
                                        </Select>
                                        <span title={item.tipo_pagamento === 'fechado' ? "PREÇO FECHADO: O consultor ganha pelo avanço (%) do projeto e não baterá ponto diário nesta disciplina." : "POR HORAS: O consultor precisará apontar as horas diárias trabalhadas e não poderá ultrapassar o Teto."} className="cursor-help mt-1 shrink-0">
                                           <HelpCircle className="w-4 h-4 text-muted-foreground hover:text-primary transition-colors" />
                                        </span>
                                      </div>
                                  </div>
                                  
                                  <div className="flex items-center gap-3">
                                    {!isFechado && (
                                      <div className="relative flex items-center">
                                        <Input type="number" value={item.horas_teto || ''} onChange={(e) => updateTetoBase(item.user_id, Number(e.target.value))} className="w-32 h-10 pr-8 font-bold text-lg text-right border-primary/30 focus-visible:ring-primary shadow-xs" placeholder="0" />
                                        <span className="absolute right-3 text-sm text-muted-foreground font-bold">h</span>
                                      </div>
                                    )}
                                    <Button variant="ghost" size="icon" onClick={() => setConsultorBaseParaRemover({ id: item.user_id, nome: cNome || 'Consultor' })} className="h-10 w-10 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 shrink-0"><Trash2 className="w-4 h-4" /></Button>
                                  </div>
                                </div>
                                
                                {(!isFechado) && (
                                  <div className="border-l-4 border-primary/20 pl-4 space-y-3 w-full p-3 rounded-r-xl border-y border-r transition-all bg-background/50">
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="font-bold text-muted-foreground uppercase tracking-wider">Disciplinas / Escopo Atribuído</span>
                                        <Button className="h-7 text-[10px] bg-primary/5 text-primary border-primary/20 hover:bg-primary/10 shadow-xs" onClick={() => { setPaletteTargetUserId(item.user_id); setPaletteOpen(true); }} size="sm" variant="outline">
                                          <PlusCircle className="w-3 h-3 mr-1"/> Adicionar Disciplina
                                        </Button>
                                    </div>

                                    {item.atividades.length === 0 ? (
                                        <div className="text-[11px] font-medium text-muted-foreground py-6 text-center border-2 border-dashed rounded-xl bg-background/80">
                                          Nenhuma disciplina atribuída a este consultor.
                                        </div>
                                    ) : (
                                        <div className="flex flex-col gap-2 pt-1">
                                          {item.atividades.map((ativNome, idx) => (
                                            <div key={idx} className="group flex items-center justify-between rounded-lg border bg-background px-3 py-2 shadow-xs hover:border-primary/40 hover:bg-primary/5 transition-all">
                                                <div className="flex items-center gap-3">
                                                  <div className="flex flex-col gap-0.5 opacity-20 group-hover:opacity-100 transition-opacity">
                                                     <button type="button" onClick={() => moverAtividadeBase(item.user_id, ativNome, 'up')} disabled={idx === 0} className="hover:text-primary disabled:opacity-30 cursor-pointer"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg></button>
                                                     <button type="button" onClick={() => moverAtividadeBase(item.user_id, ativNome, 'down')} disabled={idx === item.atividades.length - 1} className="hover:text-primary disabled:opacity-30 cursor-pointer"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>
                                                  </div>
                                                  <span className="text-sm font-semibold text-foreground/90">{ativNome}</span>
                                                </div>
                                                <button type="button" onClick={() => removeAtividadeBase(item.user_id, ativNome)} className="p-1.5 text-muted-foreground/40 hover:text-red-500 transition-colors cursor-pointer rounded-md hover:bg-red-500/10"><Trash2 className="w-4 h-4"/></button>
                                            </div>
                                          ))}
                                        </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )
                          })
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* --- MODO DISTRIBUIÇÃO MENSAL --- */}
                {viewAlocacao === 'mensal' && (
                  <Card className="flex flex-col w-full h-full shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between border-b pb-4 bg-muted/5 shrink-0">
                      <div>
                        <CardTitle className="text-base flex items-center gap-2 font-bold">
                           Distribuição de Horas
                        </CardTitle>
                        <div className="flex items-center gap-3 mt-2">
                           <div className="flex bg-background border p-1 rounded-md shadow-sm">
                             <Select value={alocMes} onValueChange={setAlocMes}>
                               <SelectTrigger className="w-32 h-8 text-xs font-bold border-none bg-transparent focus:ring-0"><SelectValue /></SelectTrigger>
                               <SelectContent>{MESES_NOME.map((m, i) => <SelectItem key={i} value={i.toString()}>{m}</SelectItem>)}</SelectContent>
                             </Select>
                             <div className="w-px bg-border my-1"></div>
                             <Select value={alocAno} onValueChange={setAlocAno}>
                               <SelectTrigger className="w-24 h-8 text-xs font-bold border-none bg-transparent focus:ring-0"><SelectValue /></SelectTrigger>
                               <SelectContent>{ANOS_DISPONIVEIS.map((ano) => <SelectItem key={ano} value={ano}>{ano}</SelectItem>)}</SelectContent>
                             </Select>
                           </div>
                           {isComOsType && alocacaoOsId && <Badge variant="secondary" className="bg-amber-500/10 text-amber-700 uppercase">OS: {osList.find(o => o.id === alocacaoOsId)?.codigo}</Badge>}
                        </div>
                      </div>
                      {contratoAtivo && <Button onClick={salvarAlocacoesNoBanco} disabled={salvando} className="gap-2 h-10 shadow-sm bg-primary text-white"><Save className="w-4 h-4" /> Gravar Distribuição no Mês</Button>}
                    </CardHeader>
                    <CardContent className="p-0 overflow-y-auto w-full bg-muted/5 flex-1 min-h-0">
                      <div className="p-6 space-y-5">
                        {carregandoAlocacoes ? (
                          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
                        ) : Object.values(alocacoes).length === 0 ? (
                           <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-20 border-2 border-dashed rounded-xl bg-card">
                             <CalendarDays className="w-12 h-12 mb-3 text-muted-foreground/30" />
                             <p className="font-semibold text-sm">Distribuição Vazia</p>
                             <p className="text-xs mt-1">Volte para a aba <b>Linha de Base</b> e configure a equipe e os tetos primeiro.</p>
                           </div>
                        ) : (
                          Object.values(alocacoes).map(aloc => {
                             const matrizRef = baseItems[aloc.consultorId];
                             const isFechado = aloc.tipo_pagamento === 'fechado';
                             const idOsValido = alocacaoOsId === 'global' ? null : (alocacaoOsId || null);

                             const alocadoOutrosMeses = allAlocacoes.filter(a => a.user_id === aloc.consultorId && a.contract_id === contratoAtivo && (idOsValido ? a.os_id === idOsValido : true) && !(a.mes === alocMes && a.ano === alocAno) && a.atividade !== 'Preço Fechado (Medição)').reduce((sum, a) => sum + Number(a.horas_disponiveis), 0);
                             const alocadoVidaLive = alocadoOutrosMeses + aloc.horasTotais;
                             
                             const medidoVida = allTimesheets.filter(t => t.user_id === aloc.consultorId && t.contract_id === contratoAtivo && (idOsValido ? t.os_id === idOsValido : true)).reduce((sum, t) => sum + (new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()), 0) / 3600000;
                             const saldoAAlocar = matrizRef ? matrizRef.horas_teto - alocadoVidaLive : 0;
                             
                             const cObj = contratos.find(c => c.id === contratoAtivo);
                             const tetoContrato = cObj?.teto_global_horas || 0;
                             const medidoContratoGlobal = allTimesheets.filter(t => t.user_id === aloc.consultorId && t.contract_id === contratoAtivo).reduce((sum, t) => sum + (new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()), 0) / 3600000;
                             
                             return (
                               <div key={aloc.consultorId} className={`border rounded-xl p-5 shadow-sm w-full transition-all hover:border-primary/50 ${isFechado ? 'bg-amber-500/5 border-amber-500/20' : 'bg-card'}`}>
                                 <div className={`flex flex-col xl:flex-row xl:justify-between xl:items-start gap-4 ${(!isSemOsType && !isFechado && !isOverheadType && aloc.atividades.length > 0) ? 'border-b border-border/60 pb-4 mb-4' : ''}`}>
                                   <div className="flex-1">
                                      <h4 className="font-black text-base text-foreground flex items-center gap-2 mb-2">
                                         {consultores.find(c => c.id === aloc.consultorId)?.nome}
                                         {isFechado && <Badge className="bg-amber-500/10 text-amber-700 text-[10px] uppercase border-none ml-2 shadow-xs" variant="secondary">Preço Fechado</Badge>}
                                      </h4>
                                      
                                      {!isFechado && matrizRef && (
                                         <div className="flex flex-wrap items-center gap-2 mt-2 text-[10px] uppercase font-mono tracking-wider bg-muted/30 p-1.5 rounded-lg border w-fit">
                                            <span className="text-primary font-bold px-2">Teto Matriz (OS): {matrizRef.horas_teto.toFixed(2).replace('.', ',')}h</span>
                                            <span className="text-muted-foreground border-l border-dashed pl-2">Global Alocado: {alocadoVidaLive.toFixed(2).replace('.', ',')}h</span>
                                            <span className="text-muted-foreground border-l border-dashed pl-2">Global Medido: {medidoVida.toFixed(2).replace('.', ',')}h</span>
                                            <span className={`px-2 py-0.5 rounded shadow-xs font-bold ml-2 ${saldoAAlocar < 0 ? 'bg-red-500 text-white' : 'bg-green-600 text-white'}`}>Saldo Matriz: {saldoAAlocar.toFixed(2).replace('.', ',')}h</span>
                                         </div>
                                      )}

                                      {isFechado && (() => {
                                         const idOsValido = alocacaoOsId === 'global' ? null : (alocacaoOsId || null);
                                         
                                         // 1. O que foi medido no passado (outros meses)
                                         const medidoOutrosMesesPerc = (allMedicoes || [])
                                           .filter(m => m.user_id === aloc.consultorId && m.contract_id === contratoAtivo && (idOsValido ? m.os_id === idOsValido : true) && !(m.mes === alocMes && m.ano === alocAno))
                                           .reduce((sum, m) => sum + Number(m.percentual || 0), 0);
                                           
                                         // 2. O que foi medido AGORA (neste mês/ciclo selecionado)
                                         const medidoNesteCicloPerc = (allMedicoes || [])
                                           .filter(m => m.user_id === aloc.consultorId && m.contract_id === contratoAtivo && (idOsValido ? m.os_id === idOsValido : true) && m.mes === alocMes && m.ano === alocAno)
                                           .reduce((sum, m) => sum + Number(m.percentual || 0), 0);

                                         // 3. Saldo final que sobra
                                         const saldoPerc = Math.max(0, 100 - medidoOutrosMesesPerc - medidoNesteCicloPerc);

                                         return (
                                           <div className="flex flex-wrap items-center gap-2 mt-2 text-[10px] uppercase font-mono tracking-wider">
                                              <span title="Percentual que já foi aprovado e pago em ciclos anteriores" className="cursor-help bg-amber-500/10 text-amber-700 dark:text-amber-400 px-2 py-1 rounded font-bold border border-amber-500/20">
                                                Já Medido (Histórico): {medidoOutrosMesesPerc.toFixed(1)}%
                                              </span>
                                              <span title="Percentual medido/aprovado EXATAMENTE neste ciclo que está selecionado na tela" className="cursor-help bg-blue-500/10 text-blue-700 dark:text-blue-400 px-2 py-1 rounded font-bold border border-blue-500/20">
                                                Neste Ciclo: {medidoNesteCicloPerc.toFixed(1)}%
                                              </span>
                                              <span title="Saldo remanescente do projeto para ser faturado no futuro" className={`cursor-help px-2 py-1 rounded font-bold shadow-sm ${saldoPerc <= 0 ? 'bg-red-500 text-white' : 'bg-green-600 text-white'}`}>
                                                Saldo Restante: {saldoPerc.toFixed(1)}%
                                              </span>
                                           </div>
                                         );
                                      })()}

                                   </div>
                                   <div className="flex items-center gap-2">
                                     {isFechado ? (() => {
                                       const idOsValido = alocacaoOsId === 'global' ? null : (alocacaoOsId || null);
                                       const medidoOutrosMesesPerc = (allMedicoes || [])
                                         .filter(m => m.user_id === aloc.consultorId && m.contract_id === contratoAtivo && (idOsValido ? m.os_id === idOsValido : true) && !(m.mes === alocMes && m.ano === alocAno))
                                         .reduce((sum, m) => sum + Number(m.percentual || 0), 0);
                                       const saldoPerc = Math.max(0, 100 - medidoOutrosMesesPerc);
                                       const key = alocacaoOsId ? `${contratoAtivo}_${alocacaoOsId}` : contratoAtivo;

                                       return (
                                         <div className="relative flex items-center">
                                           <Input
                                             type="number"
                                             min={0}
                                             max={saldoPerc}
                                             placeholder="0"
                                             value={medicoesInput[key] || ''}
                                             onChange={(e) => {
                                               let val = Number(e.target.value);
                                               if (medidoOutrosMesesPerc + val > 100) {
                                                 toast.error(`⚠️ Limite excedido! Saldo livre: ${saldoPerc.toFixed(1)}%`);
                                                 val = saldoPerc;
                                               }
                                               setMedicoesInput(p => ({ ...p, [key]: val }));
                                             }}
                                             className="w-28 h-10 pr-7 font-bold text-lg text-right text-amber-600 bg-amber-500/10 border-amber-500/30 focus-visible:ring-amber-500/50 shadow-xs"
                                           />
                                           <span className="absolute right-3 text-sm font-bold text-amber-600">%</span>
                                         </div>
                                       );
                                     })() : (
                                       <div className="relative flex items-center">
                                         <Input type="number" value={aloc.horasTotais || ''} onChange={(e) => updateHorasMensal(aloc.consultorId, Number(e.target.value))} className="w-28 h-10 pr-7 font-bold text-lg text-right text-primary bg-muted/50 border-primary/20 focus-visible:ring-primary/50 shadow-xs" disabled={aloc.atividades.length > 0} />
                                         <span className="absolute right-3 text-sm font-bold text-muted-foreground">h</span>
                                       </div>
                                     )}
                                   </div>
                                 </div>
                                 
                                 {(!isFechado && aloc.atividades.length > 0) && (
                                   <div className="pl-4 border-l-4 border-primary/20 space-y-2 mt-3 w-full bg-background p-3 rounded-r-xl shadow-xs">
                                     <div className="flex justify-between items-center text-xs mb-3">
                                        <span className="font-bold text-muted-foreground uppercase tracking-wider">{isOverheadType ? "Disciplinas do Overhead" : "Horas do Mês por Disciplina"}</span>
                                        <span className="text-[10px] text-muted-foreground/60 italic">(Adicione novas disciplinas via Linha de Base)</span>
                                     </div>
                                     {aloc.atividades.map(a => {
                                          const ativOutrosMeses = allAlocacoes.filter(x => x.user_id === aloc.consultorId && x.contract_id === contratoAtivo && (idOsValido ? x.os_id === idOsValido : true) && x.atividade === a.nome && !(x.mes === alocMes && x.ano === alocAno)).reduce((sum, x) => sum + Number(x.horas_disponiveis), 0);
                                          const ativMedido = allTimesheets.filter(t => t.user_id === aloc.consultorId && t.contract_id === contratoAtivo && (idOsValido ? t.os_id === idOsValido : true) && t.activity === a.nome).reduce((sum, t) => sum + (new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()), 0) / 3600000;
                                          
                                          return (
                                            <div key={a.id} className="flex justify-between items-center bg-muted/10 p-3 rounded-lg w-full border border-dashed border-transparent hover:border-muted-foreground/30 transition-all">
                                              <div className="flex flex-col">
                                                 <span className="font-bold text-sm text-foreground/90">{a.nome}</span>
                                                 {!isOverheadType && <span className="text-[9px] text-muted-foreground font-mono mt-1 uppercase tracking-wider">Histórico: {ativOutrosMeses.toFixed(2).replace('.', ',')}h Aloc. Anterior | {ativMedido.toFixed(2).replace('.', ',')}h Medido</span>}
                                              </div>
                                              <div className="relative w-28">
                                                 <Input type="number" className="h-9 text-right font-bold text-sm pr-7 border-primary/20 focus-visible:ring-primary/50 bg-background shadow-xs" value={a.horas || ''} onChange={(e) => updateAtivMensal(aloc.consultorId, a.id, Number(e.target.value))} />
                                                 <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">h</span>
                                              </div>
                                            </div>
                                          );
                                     })}
                                   </div>
                                 )}
                               </div>
                             )
                          })
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        )
  )
}
