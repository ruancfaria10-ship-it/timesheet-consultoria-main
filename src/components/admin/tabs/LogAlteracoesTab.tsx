// src/components/admin/tabs/LogAlteracoesTab.tsx
// Aba Log de Rastreabilidade e Auditoria das ações executadas na Central de Comando.

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { ArrowRight, HelpCircle, TerminalSquare } from 'lucide-react'
import { useAdmin } from '../AdminContext'

export default function LogAlteracoesTab() {
  const {
    logsAuditoria,
  } = useAdmin()

  return (
    (
          <Card className="border-t-4 border-t-slate-700 shadow-sm w-full h-full min-h-0 flex flex-col">
            <CardHeader className="bg-slate-500/5 border-b pb-4 shrink-0">
              <CardTitle className="text-xl flex items-center gap-2 text-slate-800 dark:text-slate-200">
                 <TerminalSquare className="w-5 h-5"/> Log de Rastreabilidade e Auditoria
                 <span title="Registro automático das alterações estruturais e financeiras feitas por gestores no sistema." className="cursor-help"><HelpCircle className="w-4 h-4 text-slate-500 hover:text-slate-800 transition-colors" /></span>
              </CardTitle>
              <CardDescription>Feed visual detalhado das últimas ações críticas executadas na plataforma.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 w-full flex-1 overflow-y-auto">
              <div className="relative border-l-2 border-slate-500/30 ml-4 space-y-6 pb-8">
                 {logsAuditoria.length === 0 ? (
                    <p className="text-muted-foreground text-sm ml-6 italic">Nenhum evento registrado ainda.</p>
                 ) : logsAuditoria.map((log) => {
                    const dataObj = new Date(log.created_at);
                    return (
                      <div key={log.id} className="relative ml-8">
                        <div className="absolute -left-10 top-1 h-5 w-5 rounded-full border-4 border-background bg-slate-600 shadow-xs"></div>
                        <div className="bg-card border rounded-xl p-4 shadow-xs hover:border-slate-500/40 transition-colors">
                           <div className="flex justify-between items-start gap-4 mb-2">
                              <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                 {log.acao}
                              </h4>
                              <div className="text-right">
                                 <span className="block text-[10px] uppercase font-bold text-muted-foreground">{dataObj.toLocaleDateString('pt-BR')}</span>
                                 <span className="block text-xs font-mono text-foreground/70">{dataObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                           </div>
                           <div className="text-sm text-foreground/90 leading-relaxed mt-1">
                             {(() => {
                                // Se for edição "de-para", usa os crachás de seta
                                const matchEdicao = log.detalhes.match(/de \[(.*?)\] para \[(.*?)\]/);
                                if (matchEdicao) {
                                  const partes = log.detalhes.split(/(de \[[^\]]*\] para \[[^\]]*\])/g);
                                  return partes.map((parte, idx) => {
                                    const m = parte.match(/de \[(.*?)\] para \[(.*?)\]/);
                                    if (m) {
                                      return (
                                        <span key={idx} className="inline-flex items-center gap-1.5 mx-1 align-middle bg-muted/30 px-1.5 py-0.5 rounded-md border border-dashed">
                                          <span className="bg-red-500/10 text-red-600 dark:text-red-400 px-1.5 py-0.5 rounded text-[11px] line-through truncate max-w-40" title={m[1]}>{m[1] || 'vazio'}</span>
                                          <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
                                          <span className="bg-green-500/10 text-green-600 dark:text-green-400 px-1.5 py-0.5 rounded text-[11px] font-bold truncate max-w-40" title={m[2]}>{m[2] || 'vazio'}</span>
                                        </span>
                                      );
                                    }
                                    return <span key={idx} className="text-foreground/90">{parte}</span>;
                                  });
                                }

                                // Se não for edição, pinta palavras-chave dinamicamente
                                const text = log.detalhes;
                                const coloredWords = text.split(/(\b(?:criado|criada|gerado|gerada|excluído|excluída|apagado|apagada|inativo|ativo|renomeada|atualizado|atualizada)\b|"[^"]*"|\([^)]*\)|[A-Z]+-\d+)/i);

                                return coloredWords.map((word, i) => {
                                   const wLower = word.toLowerCase();
                                   if (['criado', 'criada', 'gerado', 'gerada', 'ativo'].includes(wLower)) return <span key={i} className="text-green-600 dark:text-green-400 font-bold">{word}</span>;
                                   if (['excluído', 'excluída', 'apagado', 'apagada', 'inativo'].includes(wLower)) return <span key={i} className="text-red-600 dark:text-red-400 font-bold line-through ml-1 mr-1">{word}</span>;
                                   if (['renomeada', 'atualizado', 'atualizada'].includes(wLower)) return <span key={i} className="text-blue-600 dark:text-blue-400 font-bold">{word}</span>;
                                   if (word.startsWith('"') || word.startsWith('(') || word.match(/^[A-Z]+-\d+$/)) return <span key={i} className="text-primary font-bold">{word}</span>;
                                   return <span key={i} className="text-foreground/90">{word}</span>;
                                });
                             })()}
                           </div>
                           <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground mt-3 bg-muted/40 w-fit px-2 py-1 rounded">
                             Operador: <span className="text-foreground">{log.gestor_nome}</span>
                           </p>
                        </div>
                      </div>
                    )
                 })}
              </div>
            </CardContent>
          </Card>
        )
  )
}
