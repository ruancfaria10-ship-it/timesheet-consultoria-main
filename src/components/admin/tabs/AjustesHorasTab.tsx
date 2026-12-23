// src/components/admin/tabs/AjustesHorasTab.tsx
// Aba administrativa para lançamento manual, importação Excel, liberação retroativa e edição dos últimos apontamentos.

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { getLocalISODate } from '@/lib/date-cycles'
import { Trash2, Loader2, Pencil, Save, History, FileUp, FileDown, Unlock, Wrench, HelpCircle } from 'lucide-react'
import { useAdmin } from '../AdminContext'

export default function AjustesHorasTab() {
  const {
    authList,
    baixarPlanilhaPadrao,
    concederAutorizacao,
    consultores,
    contratos,
    excluirApontamentoAdmin,
    gestaoAtividade,
    gestaoAtividadesDisponiveis,
    gestaoConsultor,
    gestaoContrato,
    gestaoData,
    gestaoEditandoId,
    gestaoFim,
    gestaoInicio,
    gestaoLogsFiltrados,
    gestaoNotes,
    gestaoOs,
    gestaoSaldos,
    handleImportarTimesheetExcel,
    iniciarEdicaoApontamento,
    liberarConsultor,
    liberarData,
    loadingAuth,
    osList,
    revogarAutorizacao,
    salvando,
    salvarApontamentoAdmin,
    setGestaoAtividade,
    setGestaoConsultor,
    setGestaoContrato,
    setGestaoData,
    setGestaoEditandoId,
    setGestaoFim,
    setGestaoInicio,
    setGestaoNotes,
    setGestaoOs,
    setLiberarConsultor,
    setLiberarData,
  } = useAdmin()

  return (
    (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 w-full h-full min-h-0">
            <div className="md:col-span-5 flex flex-col gap-6 h-full min-h-0 overflow-y-auto pr-1">
              <Card className="border-t-4 border-t-purple-500 shadow-sm shrink-0">
                <CardHeader className="border-b pb-4 space-y-4">
                  <div className="flex flex-col xl:flex-row xl:justify-between items-start xl:items-center w-full gap-3">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <History className="w-4 h-4"/> Lançamento / Importação
                      <span title="Lançamento retroativo forçado ou importação de planilhas antigas. Para importar, faça o download do padrão ao lado." className="cursor-help"><HelpCircle className="w-4 h-4 text-muted-foreground hover:text-purple-500 transition-colors" /></span>
                    </CardTitle>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" className="text-purple-700 border-purple-300 hover:bg-purple-500/10 text-[10px] h-8 gap-1.5" onClick={baixarPlanilhaPadrao}>
                        <FileDown className="w-3.5 h-3.5" /> Planilha Padrão
                      </Button>
                      <div className="relative">
                        <input type="file" id="excel-ts-up" className="hidden" accept=".xlsx, .xls" onChange={handleImportarTimesheetExcel} />
                        <Button variant="default" size="sm" className="bg-purple-600 hover:bg-purple-700 text-white text-[10px] h-8 gap-1.5 shadow-sm" onClick={() => document.getElementById('excel-ts-up')?.click()}>
                          <FileUp className="w-3.5 h-3.5" /> Importar Arquivo
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 pt-4 text-xs">
                  <div className="space-y-1"><Label>Engenheiro</Label><Select value={gestaoConsultor} onValueChange={setGestaoConsultor}><SelectTrigger className="h-9"><SelectValue placeholder="Selecione..." /></SelectTrigger><SelectContent>{consultores.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent></Select></div>
                  <div className="space-y-1">
                    <Label>Contrato</Label>
                    <Select value={gestaoContrato} onValueChange={(val) => { setGestaoContrato(val); setGestaoOs(''); }}>
                      <SelectTrigger className="h-9"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                      <SelectContent>{contratos.filter(c => c.status_ativo).map(c => <SelectItem key={c.id} value={c.id}>{c.codigo} - {c.nome}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>

                  {contratos.find(c => c.id === gestaoContrato)?.tipo === 'continuado_com_os' && (
                    <div className="space-y-1">
                      <Label>Ordem de Serviço (OS)</Label>
                      <Select value={gestaoOs} onValueChange={setGestaoOs}>
                        <SelectTrigger className="h-9 border-amber-500/30"><SelectValue placeholder="Selecione a OS..." /></SelectTrigger>
                        <SelectContent>
                          {osList.filter(o => o.contract_id === gestaoContrato && o.status_ativa !== false).map(o => (
                            <SelectItem key={o.id} value={o.id}>{o.codigo} - {o.descricao}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="space-y-1"><Label>Disciplina / Escopo</Label><Select value={gestaoAtividade} onValueChange={setGestaoAtividade} disabled={!gestaoContrato}><SelectTrigger className="h-9"><SelectValue placeholder="Selecione..." /></SelectTrigger><SelectContent>{gestaoAtividadesDisponiveis.map((a: string) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent></Select></div>
                  <div className="grid grid-cols-2 gap-3"><div className="space-y-1"><Label>Data</Label><Input type="date" value={gestaoData} onChange={e => setGestaoData(e.target.value)} className="h-9" /></div><div className="grid grid-cols-2 gap-1"><div className="space-y-1"><Label>Início</Label><Input type="time" value={gestaoInicio} onChange={e => setGestaoInicio(e.target.value)} className="h-9 px-1" /></div><div className="space-y-1"><Label>Fim</Label><Input type="time" value={gestaoFim} onChange={e => setGestaoFim(e.target.value)} className="h-9 px-1" /></div></div></div>
                  <div className="space-y-1">
                    <Label>Observação Interna</Label>
                    <Input onChange={(e) => setGestaoNotes(e.target.value)} placeholder="Descreva o escopo realizado..." value={gestaoNotes} className="h-9" />
                  </div>

                  {gestaoSaldos && gestaoAtividade !== 'Sem atividade específica' && (
                     <div className="bg-muted/30 border p-3 rounded-lg flex items-center justify-between text-xs my-3 shadow-sm">
                        <div>
                           <p className="font-bold text-foreground">Saldo da Disciplina / Projeto</p>
                           <p className="text-muted-foreground mt-0.5">Orçado: {gestaoSaldos.isSemOs ? '∞' : `${gestaoSaldos.orcado.toFixed(2).replace('.', ',')}h`} | Consumido: {gestaoSaldos.gasto.toFixed(2).replace('.', ',')}h</p>
                        </div>
                        <div className="text-right">
                           <Badge className={`font-mono shadow-sm text-white border-none ${gestaoSaldos.isSemOs ? 'bg-amber-500' : (gestaoSaldos.saldo < 0 ? 'bg-red-500' : 'bg-green-600')}`}>
                             {gestaoSaldos.isSemOs && <Wrench className="w-3 h-3 mr-1"/>}
                             {gestaoSaldos.isSemOs ? 'Ilimitado' : `${gestaoSaldos.saldo.toFixed(2).replace('.', ',')}h livres`}
                           </Badge>
                        </div>
                     </div>
                  )}
                  
                  <div className="flex gap-2 mt-2">
                    
                     <Button onClick={salvarApontamentoAdmin} disabled={salvando} className="flex-1 h-9 bg-purple-600 hover:bg-purple-700 text-xs">
                        {salvando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1" />} {gestaoEditandoId ? 'Atualizar Histórico' : 'Gravar Horas'}
                     </Button>
                     {gestaoEditandoId && (
                        <Button 
                           variant="outline" 
                           onClick={() => {
                              setGestaoEditandoId(null);
                              setGestaoNotes('');
                              setGestaoData(getLocalISODate(new Date()));
                              setGestaoInicio('08:00');
                              setGestaoFim('12:00');
                              setGestaoConsultor('');
                              setGestaoContrato('');
                              setGestaoOs('');
                           }} 
                           className="h-9 text-xs border-dashed"
                        >
                           Cancelar Edição
                        </Button>
                     )}
                  </div>
                </CardContent>
              </Card>

              {/* 🌟 CARD DE LIBERAÇÃO RETROATIVA */}
              <Card className="border-t-4 border-t-green-500 shadow-sm shrink-0">
                <CardHeader className="border-b pb-4">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Unlock className="w-4 h-4"/> Liberação Retroativa (Equipe)
                    <span title="Autorize dias passados para que o próprio consultor consiga registrar/editar horas pelo seu painel." className="cursor-help"><HelpCircle className="w-4 h-4 text-muted-foreground hover:text-green-600 transition-colors" /></span>
                  </CardTitle>
                  <CardDescription className="text-[10px]">Autorize consultores a editarem dias passados no painel deles.</CardDescription>
                </CardHeader>
                <CardContent className="pt-4 space-y-3 text-xs">
                  <div className="space-y-1">
                    <Label>Consultor</Label>
                    <Select value={liberarConsultor} onValueChange={setLiberarConsultor}>
                      <SelectTrigger className="h-9"><SelectValue placeholder="Selecione o consultor..." /></SelectTrigger>
                      <SelectContent>
                        {consultores.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Data Liberada</Label>
                    <Input type="date" value={liberarData} onChange={e => setLiberarData(e.target.value)} className="h-9" />
                  </div>
                  <Button onClick={concederAutorizacao} disabled={salvando} className="w-full bg-green-600 hover:bg-green-700 h-9 text-xs mt-2"><Unlock className="w-3.5 h-3.5 mr-1" /> Conceder Acesso Temporário</Button>

                  <div className="mt-4 pt-4 border-t space-y-2">
                    <Label className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Acessos Ativos</Label>
                    {loadingAuth ? <Loader2 className="w-4 h-4 animate-spin mx-auto text-muted-foreground" /> : authList.length === 0 ? <p className="text-[10px] text-center text-muted-foreground py-4 border rounded border-dashed">Nenhuma liberação ativa.</p> : (
                      <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                        {authList.map(auth => {
                          const nome = consultores.find(c => c.id === auth.user_id)?.nome || 'Desconhecido';
                          return (
                            <div key={auth.id} className="flex justify-between items-center bg-muted/30 p-2 rounded-md border shadow-xs">
                              <div>
                                <p className="font-bold">{nome.split(' ')[0]}</p>
                                <p className="text-[10px] text-muted-foreground font-mono">{auth.data_liberada.split('-').reverse().join('/')}</p>
                              </div>
                              <Button size="icon" variant="ghost" className="h-6 w-6 text-red-500 hover:bg-red-500/10" onClick={() => revogarAutorizacao(auth.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="md:col-span-7 h-full flex flex-col min-h-0">
              <Card className="flex flex-col shadow-sm w-full h-full min-h-0">
                <CardHeader className="border-b py-3 bg-muted/10 shrink-0">
                  <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Últimos Lançamentos Efetuados</CardTitle>
                </CardHeader>
                <CardContent className="p-0 overflow-y-auto flex-1 divide-y text-xs w-full relative">
                  <div className="absolute inset-0 overflow-y-auto">
                    {gestaoLogsFiltrados.map(t => {
                      const s = new Date(t.start_at); const e = t.end_at ? new Date(t.end_at) : new Date();
                      return (
                        <div key={t.id} className="p-4 hover:bg-muted/40 flex justify-between items-center w-full transition-colors">
                          <div>
                            <p className="font-bold text-foreground text-sm">{consultores.find(c => c.id === t.user_id)?.nome}</p>
                            <p className="text-[10px] text-muted-foreground mt-1 font-medium">{contratos.find(c => c.id === t.contract_id)?.codigo}{t.os_id ? ` • ${osList.find(o => o.id === t.os_id)?.codigo}` : ''} • {t.activity} • {s.toLocaleDateString('pt-BR')}</p>
                            {t.notes && <p className="text-[11px] italic text-primary font-medium mt-1.5 truncate max-w-sm">"{t.notes}"</p>}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Badge variant="secondary" className="font-mono bg-primary/10 text-primary border-none h-7 px-2 text-xs">{((e.getTime() - s.getTime()) / 3600000).toFixed(2).replace('.', ',')}h</Badge>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => iniciarEdicaoApontamento(t)}><Pencil className="w-3.5 h-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-red-500 hover:bg-red-500/10" onClick={() => excluirApontamentoAdmin(t.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )
  )
}
