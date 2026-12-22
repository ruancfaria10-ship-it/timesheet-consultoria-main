// src/components/admin/tabs/OrdensServicoTab.tsx
// Aba de cadastro e gestão de Ordens de Serviço (OS) vinculadas a contratos sob demanda.

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Trash2, Pencil, Check, X, FolderTree, HelpCircle } from 'lucide-react'
import { useAdmin } from '../AdminContext'

export default function OrdensServicoTab() {
  const {
    apagarOS,
    contratos,
    criarOS,
    editOsCodigo,
    editOsDescricao,
    editOsStatus,
    iniciarEdicaoOS,
    osCodigo,
    osContratoId,
    osDescricao,
    osEditandoId,
    osList,
    salvarEdicaoOS,
    setEditOsCodigo,
    setEditOsDescricao,
    setEditOsStatus,
    setOsCodigo,
    setOsContratoId,
    setOsDescricao,
    setOsEditandoId,
  } = useAdmin()

  return (
    (
          <Card className="border-t-4 border-t-amber-500 w-full">
            <CardHeader><CardTitle className="flex items-center gap-2">Central de Ordens de Serviço (OS) <span title="Para contratos 'Sob Demanda', cadastre aqui as OSs vinculadas e seus escopos." className="cursor-help"><HelpCircle className="w-4 h-4 text-muted-foreground hover:text-primary transition-colors" /></span></CardTitle><CardDescription>Distribua os subcontratos e limites de horas dos Contratos Sob Demanda.</CardDescription></CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap gap-4 items-end bg-amber-500/5 p-4 rounded-xl border border-amber-500/10">
                <div className="space-y-2 flex-1 min-w-62.5"><Label>Contrato Mestre (Sob Demanda)</Label>
                  <Select value={osContratoId} onValueChange={setOsContratoId}>
                    <SelectTrigger className="bg-background border-amber-500/30"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>{contratos.filter(c => c.tipo === 'continuado_com_os' && c.status_ativo).map(c => <SelectItem key={c.id} value={c.id}>{c.codigo} - {c.nome}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 w-32"><Label>Código OS</Label><Input placeholder="OS-001" value={osCodigo} onChange={e => setOsCodigo(e.target.value)} className="uppercase" /></div>
                <div className="space-y-2 flex-1"><Label>Escopo / Descrição</Label><Input placeholder="Projeto X..." value={osDescricao} onChange={e => setOsDescricao(e.target.value)} /></div>
                <Button onClick={criarOS} className="bg-amber-500 hover:bg-amber-600 text-white shadow-sm"><FolderTree className="w-4 h-4 mr-2"/> Vincular OS</Button>
              </div>

              <div className="border rounded-xl divide-y bg-card shadow-sm w-full">
                {osList.filter(o => o.contract_id === osContratoId).length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">Selecione um Contrato Mestre acima para visualizar suas Ordens de Serviço.</div>
                ) : osList.filter(o => o.contract_id === osContratoId).map(os => (
                  <div key={os.id} className={`p-4 flex flex-wrap justify-between items-center transition-colors ${os.status_ativa === false ? 'bg-muted/30 opacity-75' : 'hover:bg-muted/10'}`}>
                    {osEditandoId === os.id ? (
                      <div className="flex flex-1 gap-3 items-center w-full">
                        <Input value={editOsCodigo} onChange={e => setEditOsCodigo(e.target.value)} className="w-24 uppercase font-bold" />
                        <Input value={editOsDescricao} onChange={e => setEditOsDescricao(e.target.value)} className="flex-1" />
                        <div className="flex gap-2 border p-2 rounded-md bg-background h-9 items-center"><Switch id={`st-os-${os.id}`} checked={editOsStatus} onCheckedChange={setEditOsStatus} /><Label htmlFor={`st-os-${os.id}`}>{editOsStatus ? 'Ativa' : 'Inativa'}</Label></div>
                        <Button size="icon" variant="ghost" className="text-green-500" onClick={() => salvarEdicaoOS(os.id)}><Check className="w-4 h-4" /></Button>
                        <Button size="icon" variant="ghost" onClick={() => setOsEditandoId(null)}><X className="w-4 h-4" /></Button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-4">
                          <div><p className={`font-bold text-sm ${os.status_ativa === false ? 'text-muted-foreground' : 'text-amber-600'}`}>{os.codigo}</p><p className="text-xs text-muted-foreground mt-0.5">{os.descricao || 'Sem descrição cadastrada'}</p></div>
                          <Badge variant="secondary" className={`border-none ml-4 text-[10px] uppercase ${os.status_ativa === false ? 'bg-red-500/10 text-red-600' : 'bg-primary/10 text-primary'}`}>
                            {os.status_ativa === false ? 'Inativa' : 'Controlado pela Matriz'}
                          </Badge>
                        </div>
                        {os.codigo !== '🛠️ Pequenos Suportes' && (
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => iniciarEdicaoOS(os)}><Pencil className="w-3.5 h-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:bg-red-500/10" onClick={() => apagarOS(os.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )
  )
}
