// src/components/admin/AdminDashboard.tsx
// Shell enxuto da Central de Comando (/admin): barra lateral retrátil,
// carregamento sob demanda (React.lazy) das 11 abas e modais globais.
// Toda a lógica de estado e dados vive em `./useAdminState.tsx`.

import { Suspense, lazy } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { MESES_NOME } from '@/lib/date-cycles'
import { formatHoursBR } from '@/lib/format'
import { PlusCircle, Trash2, Loader2, Pencil, Check, X, Save, Sun, Moon, Layers, CalendarDays, History, FolderTree, AlertTriangle, Building2, UserCog, Receipt, Briefcase, Clock, Contact2, Users, RefreshCw, PanelLeftClose, PanelLeftOpen, Scissors, TerminalSquare, LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { AdminContext } from './AdminContext'
import { useAdminState } from './useAdminState'

const ContratosTab = lazy(() => import('./tabs/ContratosTab'))
const OrdensServicoTab = lazy(() => import('./tabs/OrdensServicoTab'))
const AlocacaoBaseTab = lazy(() => import('./tabs/AlocacaoBaseTab'))
const EquipeAcessosTab = lazy(() => import('./tabs/EquipeAcessosTab'))
const AjustesHorasTab = lazy(() => import('./tabs/AjustesHorasTab'))
const PainelConsultorTab = lazy(() => import('./tabs/PainelConsultorTab'))
const FolhaMensalTab = lazy(() => import('./tabs/FolhaMensalTab'))
const PainelContratosTab = lazy(() => import('./tabs/PainelContratosTab'))
const ExportarClientesTab = lazy(() => import('./tabs/ExportarClientesTab'))
const LogAlteracoesTab = lazy(() => import('./tabs/LogAlteracoesTab'))
const RadarAlertasTab = lazy(() => import('./tabs/RadarAlertasTab'))

export function AdminDashboard() {
  const adminCtx = useAdminState()
  const {
    adminLogado,
    baseItems,
    loading,
    catalogoDoContrato,
    consultorBaseParaRemover,
    consultores,
    contratos,
    gestaoAtividade,
    gestaoAtividadesDisponiveis,
    gestaoConsultor,
    gestaoContrato,
    gestaoContratosDisponiveis,
    gestaoData,
    gestaoFim,
    gestaoInicio,
    gestaoNotes,
    gestaoOs,
    gestaoOsDisponiveis,
    gestaoSaldos,
    handleAddActivityFromPalette,
    handleInsertFromPalette,
    handlePaletteMouseDown,
    isAdminSidebarOpen,
    isFinanceiro,
    isModalEdicaoOpen,
    isPaletteOpen,
    isReguaModalOpen,
    liquidandoRegua,
    liquidarPassado,
    menuAtivo,
    newActivityName,
    osList,
    palettePos,
    paletteTargetUserId,
    reguaAjustesData,
    reguaBaseAjustesData,
    reguaData,
    removeConsultorBase,
    removeContractActivity,
    renameContractActivity,
    salvando,
    salvarApontamentoAdmin,
    setConsultorBaseParaRemover,
    setGestaoAtividade,
    setGestaoContrato,
    setGestaoData,
    setGestaoFim,
    setGestaoInicio,
    setGestaoNotes,
    setGestaoOs,
    setIsAdminSidebarOpen,
    setIsModalEdicaoOpen,
    setIsReguaModalOpen,
    setMenuAtivo,
    setNewActivityName,
    setPaletteOpen,
    setPaletteTargetUserId,
    theme,
    toggle,
  } = adminCtx

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>

  return (
    <AdminContext.Provider value={adminCtx}>
    <div className="flex h-full w-full overflow-hidden bg-transparent">
      
      {/* 🧭 SIDEBAR LATERAL PROFISSIONAL RETRÁTIL */}
      <aside className={`bg-card border-r flex flex-col shrink-0 h-full transition-all duration-300 ${isAdminSidebarOpen ? 'w-64' : 'w-18'}`}>
        
        {/* CABEÇALHO DO MENU */}
        <div className={`p-3 border-b flex items-center bg-primary/5 shrink-0 h-18 ${isAdminSidebarOpen ? 'justify-between gap-2' : 'justify-center'}`}>
          {isAdminSidebarOpen && (
            <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4 text-primary" />
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-sm tracking-tight leading-snug py-0.5 truncate">Engeprice</h2>
                <p className="text-[10px] text-muted-foreground leading-tight truncate">Management ERP</p>
              </div>
            </div>
          )}
          <Button variant="ghost" size="icon" className="shrink-0 h-8 w-8 text-muted-foreground hover:bg-primary/10 hover:text-primary" onClick={() => setIsAdminSidebarOpen(!isAdminSidebarOpen)} title={isAdminSidebarOpen ? 'Recolher menu' : 'Expandir menu'}>
             {isAdminSidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </Button>
        </div>
        
        {/* ITENS DO MENU */}
        <nav className={`p-4 flex-1 space-y-6 overflow-y-auto min-h-0 overflow-x-hidden scrollbar-none ${!isAdminSidebarOpen ? 'px-2' : ''}`}>
          {!isFinanceiro && (
            <>
              <div>
                {isAdminSidebarOpen ? <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-3 mb-2">Engenharia</p> : <div className="h-px bg-border w-full my-2"></div>}
                <div className="space-y-1">
                  <button onClick={() => setMenuAtivo('contratos')} className={`w-full px-3 py-2 text-xs font-medium rounded-lg flex items-center transition-colors ${!isAdminSidebarOpen ? 'justify-center' : 'gap-2.5 text-left'} ${menuAtivo === 'contratos' ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'}`} title={!isAdminSidebarOpen ? "Contratos de Clientes" : ""}><Briefcase className="w-4 h-4 shrink-0"/> {isAdminSidebarOpen && <span className="truncate">Contratos de Clientes</span>}</button>
                  <button onClick={() => setMenuAtivo('os')} className={`w-full px-3 py-2 text-xs font-medium rounded-lg flex items-center transition-colors ${!isAdminSidebarOpen ? 'justify-center' : 'gap-2.5 text-left'} ${menuAtivo === 'os' ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'}`} title={!isAdminSidebarOpen ? "Ordens de Serviço (OS)" : ""}><FolderTree className="w-4 h-4 shrink-0"/> {isAdminSidebarOpen && <span className="truncate">Ordens de Serviço</span>}</button>
                  <button onClick={() => setMenuAtivo('equipe')} className={`w-full px-3 py-2 text-xs font-medium rounded-lg flex items-center transition-colors ${!isAdminSidebarOpen ? 'justify-center' : 'gap-2.5 text-left'} ${menuAtivo === 'equipe' ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'}`} title={!isAdminSidebarOpen ? "Equipe & Acessos" : ""}><Users className="w-4 h-4 shrink-0"/> {isAdminSidebarOpen && <span className="truncate">Equipe & Acessos</span>}</button>
                </div>
              </div>
              <div>
                {isAdminSidebarOpen ? <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-3 mb-2">Lançamentos</p> : <div className="h-px bg-border w-full my-2"></div>}
                <div className="space-y-1">
                  <button onClick={() => setMenuAtivo('alocacoes')} className={`w-full px-3 py-2 text-xs font-medium rounded-lg flex items-center transition-colors ${!isAdminSidebarOpen ? 'justify-center' : 'gap-2.5 text-left'} ${menuAtivo === 'alocacoes' ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'}`} title={!isAdminSidebarOpen ? "Alocação & Linha Base" : ""}><Clock className="w-4 h-4 shrink-0"/> {isAdminSidebarOpen && <span className="truncate">Alocação & Base</span>}</button>
                  <button onClick={() => setMenuAtivo('gestao')} className={`w-full px-3 py-2 text-xs font-medium rounded-lg flex items-center transition-colors ${!isAdminSidebarOpen ? 'justify-center' : 'gap-2.5 text-left'} ${menuAtivo === 'gestao' ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'}`} title={!isAdminSidebarOpen ? "Ajustes de Horas (Admin)" : ""}><History className="w-4 h-4 shrink-0"/> {isAdminSidebarOpen && <span className="truncate">Ajustes de Horas</span>}</button>
                </div>
              </div>
            </>
          )}
          <div>
            {isAdminSidebarOpen ? <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-3 mb-2">Indicadores</p> : <div className="h-px bg-border w-full my-2"></div>}
            <div className="space-y-1">
              <button onClick={() => setMenuAtivo('resumo-consultor')} className={`w-full px-3 py-2 text-xs font-medium rounded-lg flex items-center transition-colors ${!isAdminSidebarOpen ? 'justify-center' : 'gap-2.5 text-left'} ${menuAtivo === 'resumo-consultor' ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'}`} title={!isAdminSidebarOpen ? "Painel Consultor" : ""}><Contact2 className="w-4 h-4 shrink-0"/> {isAdminSidebarOpen && <span className="truncate">Painel Consultor</span>}</button>
              <button onClick={() => setMenuAtivo('dash-global')} className={`w-full px-3 py-2 text-xs font-medium rounded-lg flex items-center transition-colors ${!isAdminSidebarOpen ? 'justify-center' : 'gap-2.5 text-left'} ${menuAtivo === 'dash-global' ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'}`} title={!isAdminSidebarOpen ? "Painel Contratos" : ""}><Layers className="w-4 h-4 shrink-0"/> {isAdminSidebarOpen && <span className="truncate">Painel Contratos</span>}</button>
            </div>
          </div>
          <div>
            {isAdminSidebarOpen ? <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-3 mb-2">Financeiro</p> : <div className="h-px bg-border w-full my-2"></div>}
            <div className="space-y-1">
              <button onClick={() => setMenuAtivo('dash-mensal')} className={`w-full px-3 py-2 text-xs font-medium rounded-lg flex items-center transition-colors ${!isAdminSidebarOpen ? 'justify-center' : 'gap-2.5 text-left'} ${menuAtivo === 'dash-mensal' ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'}`} title={!isAdminSidebarOpen ? "Folha (Mensal)" : ""}><CalendarDays className="w-4 h-4 shrink-0"/> {isAdminSidebarOpen && <span className="truncate">Folha (Mensal)</span>}</button>
              <button onClick={() => setMenuAtivo('faturamento-cliente')} className={`w-full px-3 py-2 text-xs font-medium rounded-lg flex items-center transition-colors ${!isAdminSidebarOpen ? 'justify-center' : 'gap-2.5 text-left'} ${menuAtivo === 'faturamento-cliente' ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'}`} title={!isAdminSidebarOpen ? "Exportar Clientes" : ""}><Receipt className="w-4 h-4 shrink-0"/> {isAdminSidebarOpen && <span className="truncate">Exportar Clientes</span>}</button>
            </div>
          </div>
          {!isFinanceiro && (
            <div>
              {isAdminSidebarOpen ? <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-3 mb-2">Alertas e Registros</p> : <div className="h-px bg-border w-full my-2"></div>}
              <div className="space-y-1">
                <button onClick={() => setMenuAtivo('alertas')} className={`w-full px-3 py-2 text-xs font-medium rounded-lg flex items-center transition-colors bg-red-500/5 ${!isAdminSidebarOpen ? 'justify-center' : 'gap-2.5 text-left'} ${menuAtivo === 'alertas' ? 'bg-red-500! text-white' : 'text-red-600 hover:bg-red-500/10'}`} title={!isAdminSidebarOpen ? "Radar de Alertas" : ""}><AlertTriangle className="w-4 h-4 shrink-0"/> {isAdminSidebarOpen && <span className="truncate">Radar de Alertas</span>}</button>
                <button onClick={() => setMenuAtivo('log-alteracoes')} className={`w-full px-3 py-2 text-xs font-medium rounded-lg flex items-center transition-colors bg-slate-500/10 ${!isAdminSidebarOpen ? 'justify-center' : 'gap-2.5 text-left'} ${menuAtivo === 'log-alteracoes' ? 'bg-slate-700 dark:bg-slate-200 text-white dark:text-slate-900' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-500/20'}`} title={!isAdminSidebarOpen ? "Log de Alterações" : ""}><TerminalSquare className="w-4 h-4 shrink-0"/> {isAdminSidebarOpen && <span className="truncate">Log de Alterações</span>}</button>
              </div>
            </div>
          )}
        </nav>
        
        {/* RODAPÉ DO MENU */}
        <div className={`p-3 border-t flex items-center bg-muted/40 shrink-0 ${!isAdminSidebarOpen ? 'justify-center flex-col gap-3' : 'justify-between gap-2'}`}>
          <div className={`flex items-center gap-2 p-1 pr-2.5 rounded-full border shrink-0 min-w-0 ${isFinanceiro ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-primary/10 border-primary/20'}`} title={adminLogado?.nome || (isFinanceiro ? 'Financeiro' : 'Admin')}>
            {adminLogado?.avatar_url ? (
              <img
                src={adminLogado.avatar_url}
                alt={adminLogado.nome}
                className="w-7 h-7 rounded-full object-cover border border-background shrink-0"
              />
            ) : (
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${isFinanceiro ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-primary/20 text-primary'}`}>
                {(adminLogado?.nome || (isFinanceiro ? 'FI' : 'AD')).substring(0, 2).toUpperCase()}
              </div>
            )}
            {isAdminSidebarOpen && (
              <span className={`text-xs font-bold truncate max-w-20 ${isFinanceiro ? 'text-emerald-700 dark:text-emerald-400' : 'text-foreground'}`}>
                {adminLogado?.nome ? adminLogado.nome.split(' ')[0] : (isFinanceiro ? 'Financeiro' : 'Admin')}
              </span>
            )}
          </div>

          <div className={`flex items-center gap-1.5 ${!isAdminSidebarOpen ? 'flex-col' : ''}`}>
            <Button size="icon" variant="outline" onClick={() => { toast.info("Atualizando painel..."); setTimeout(() => window.location.reload(), 300); }} title="Atualizar Aplicativo" className="w-8 h-8 rounded-full shadow-sm bg-background hover:bg-primary/10 hover:text-primary shrink-0">
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={toggle} className="rounded-full w-8 h-8 shrink-0" title="Alternar Tema">
              {theme === 'dark' ? <Sun className="w-4 h-4 text-yellow-500" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={() => supabase.auth.signOut()} className="rounded-full w-8 h-8 text-destructive hover:bg-destructive/10 shrink-0" title="Sair da Conta">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* 🌟 BLINDAGEM SPRINT 4: Padding responsivo (p-4 sm:p-6 md:p-8 lg:p-10) para não espremer em telas menores/zoom */}
      <main className="flex-1 p-4 sm:p-6 md:p-8 lg:p-10 overflow-y-auto overflow-x-hidden h-full relative w-full max-w-none">
        
        {/* VIEW: CONTRATOS */}
        <Suspense fallback={<div className="flex items-center justify-center p-12 text-muted-foreground text-sm"><Loader2 className="w-5 h-5 animate-spin mr-2" /> Carregando módulo...</div>}>
          {menuAtivo === 'contratos' && <ContratosTab />}

        {/* VIEW: ORDENS DE SERVIÇO */}
        {menuAtivo === 'os' && <OrdensServicoTab />}

        {/* 🌟 VIEW: ALOCAÇÃO DE CONSULTORES & LINHA DE BASE */}
        {menuAtivo === 'alocacoes' && <AlocacaoBaseTab />}

        {/* VIEW: EQUIPE & ACESSOS (COM SUB-ABAS: MEMBROS, PROJEÇÃO DE CICLOS E PERFORMANCE) */}
        {menuAtivo === 'equipe' && <EquipeAcessosTab />}

        {/* VIEW: MEDIÇÕES PREÇOS FECHADOS (%) */}
        

        {/* VIEW: GESTÃO DE APONTAMENTOS (ADMIN) */}
        {menuAtivo === 'gestao' && <AjustesHorasTab />}

        {/* 🌟 NOVO VIEW: PAINEL POR CONSULTOR (Avatar dinâmico) */}
        {menuAtivo === 'resumo-consultor' && <PainelConsultorTab />}

        {/* VIEW: DASHBOARD MENSAL (PAGAMENTO CONSULTOR) */}
        {menuAtivo === 'dash-mensal' && <FolhaMensalTab />}

        {/* VIEW: DASHBOARD GLOBAL (PAINEL DOS CONTRATOS) */}
        {menuAtivo === 'dash-global' && <PainelContratosTab />}

        {/* VIEW: DASHBOARD DE FATURAMENTO - CLIENTES */}
        {menuAtivo === 'faturamento-cliente' && <ExportarClientesTab />}

        {/* VIEW: LOG DE RASTREABILIDADE (ITEM 8) */}
        {menuAtivo === 'log-alteracoes' && <LogAlteracoesTab />}

        

          {/* ========================================================= */}
          {/* 🌟 RADAR DE ALERTAS EXECUTIVOS — GOVERNANÇA (DIEGO & RUAN)  */}
          {/* ========================================================= */}
          {menuAtivo === 'alertas' && <RadarAlertasTab />}
        </Suspense>

        {/* MODAL: PASSAR A RÉGUA */}
        <Dialog open={isReguaModalOpen} onOpenChange={setIsReguaModalOpen}>
          <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col bg-card">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-amber-600"><Scissors className="w-5 h-5"/> Liquidar e Igualar Saldos Remanescentes</DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto space-y-6 py-4 pr-2">
              
              {/* BLOCO 1: RESUMO DOS CONTRATOS */}
              <div>
                {reguaData.length === 0 ? (
                   <p className="text-center text-muted-foreground text-sm py-4 border border-dashed rounded-lg">Não há contratos com saldo global pendente em meses anteriores.</p>
                ) : (
                   <>
                     <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                       Foram encontrados <strong className="text-foreground">{reguaData.length} agrupamentos (Consultor x Contrato)</strong> no passado com diferença de saldo.
                     </p>
                     <div className="border rounded-md overflow-hidden text-xs">
                       <table className="w-full text-left">
                         <thead className="bg-muted/50">
                           <tr>
                             <th className="p-2.5 font-semibold">Consultor</th>
                             <th className="p-2.5 font-semibold">Contrato / OS</th>
                             <th className="p-2.5 font-semibold">Ciclo (Mês/Ano)</th>
                             <th className="p-2.5 text-right font-semibold">Saldo Pendente</th>
                           </tr>
                         </thead>
                         <tbody className="divide-y max-h-40 overflow-y-auto">
                           {reguaData.map((r, i) => (
                             <tr key={i} className="hover:bg-muted/10">
                               <td className="p-2.5 font-medium">{r.consultorNome}</td>
                               <td className="p-2.5">
                                 <div className="flex flex-col">
                                   <span>
                                     <span className="font-mono font-bold text-primary">{r.contratoCodigo}</span>
                                     {r.contratoNome && <span className="text-foreground/90 font-medium"> — {r.contratoNome}</span>}
                                   </span>
                                   {r.osCodigo && (
                                     <span className="text-[10px] font-bold text-amber-600 dark:text-amber-500 mt-0.5">
                                       OS: {r.osCodigo}
                                     </span>
                                   )}
                                 </div>
                               </td>
                               <td className="p-2.5 font-mono">{MESES_NOME[parseInt(r.mes)]}/{r.ano}</td>
                               <td className="p-2.5 text-right font-bold text-amber-600">{formatHoursBR(r.saldoRemanescente)}</td>
                             </tr>
                           ))}
                         </tbody>
                       </table>
                     </div>
                     <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl flex justify-between items-center mt-2 shadow-sm">
                       <span className="font-bold text-amber-700">Saldo Total de Ajuste (Liquidar Sobras / Cobrir Déficits):</span>
                       <span className="font-mono text-xl font-black text-amber-700">{formatHoursBR(reguaData.reduce((sum, r) => sum + r.saldoRemanescente, 0))}</span>
                     </div>
                   </>
                )}
              </div>

              {/* BLOCO 2: AJUSTE GRANULAR DE ATIVIDADES */}
              {reguaAjustesData.length > 0 && (
                 <div className="pt-4 border-t">
                    <h4 className="font-bold text-sm text-foreground mb-2 flex items-center gap-2"><RefreshCw className="w-4 h-4 text-blue-600"/> Detalhamento: Ajustes por Disciplina</h4>
                    <p className="text-xs text-muted-foreground mb-3">
                       As <strong>{reguaAjustesData.length} disciplinas</strong> abaixo terão suas horas orçadas igualadas ao gasto real no banco de dados. Isso corrigirá sobras (zerando saldo) e compensará déficits (onde o gasto foi maior que o orçado).
                    </p>
                    <div className="border rounded-md overflow-hidden text-xs">
                     <table className="w-full text-left">
                       <thead className="bg-muted/50">
                         <tr>
                           <th className="p-2.5 font-semibold">Consultor</th>
                           <th className="p-2.5 font-semibold">Contrato / OS / Disciplina</th>
                           <th className="p-2.5 text-right font-semibold">Orçado Atual</th>
                           <th className="p-2.5 text-right font-semibold">Gasto Real</th>
                           <th className="p-2.5 text-center font-semibold w-32">Ação do Sistema</th>
                         </tr>
                       </thead>
                       <tbody className="divide-y max-h-52 overflow-y-auto">
                         {reguaAjustesData.map((r, i) => (
                           <tr key={i} className="hover:bg-muted/10">
                             <td className="p-2.5 font-medium">{r.consultorNome}</td>
                             <td className="p-2.5 flex flex-col">
                               <span>
                                 <span className="font-mono font-bold text-primary">{r.contratoCodigo}</span>
                                 {r.contratoNome && <span className="text-foreground/90 font-medium"> — {r.contratoNome}</span>}
                               </span>
                               {r.osCodigo && (
                                 <span className="text-[10px] font-bold text-amber-600 dark:text-amber-500">
                                   OS: {r.osCodigo}
                                 </span>
                               )}
                               <span className="text-muted-foreground truncate max-w-80 mt-0.5" title={r.atividade}>
                                 ↳ {r.atividade}
                               </span>
                             </td>
                             <td className="p-2.5 text-right font-mono">{formatHoursBR(r.orcado)}</td>
                             <td className="p-2.5 text-right font-mono text-foreground font-bold">{formatHoursBR(r.gasto)}</td>
                             <td className="p-2.5 text-center">
                                {r.diferenca > 0 ? (
                                   <Badge variant="outline" className="text-amber-600 bg-amber-500/10 border-amber-500/30 whitespace-nowrap">Liquida -{formatHoursBR(r.diferenca)}</Badge>
                                ) : (
                                   <Badge variant="outline" className="text-blue-600 bg-blue-500/10 border-blue-500/30 whitespace-nowrap">Cobre +{formatHoursBR(Math.abs(r.diferenca))}</Badge>
                                )}
                             </td>
                           </tr>
                         ))}
                       </tbody>
                     </table>
                   </div>
                 </div>
              )}

              {/* BLOCO 3: AJUSTE DA MATRIZ (PEQUENOS SUPORTES) */}
              {reguaBaseAjustesData.length > 0 && (
                 <div className="pt-4 border-t">
                    <h4 className="font-bold text-sm text-foreground mb-2 flex items-center gap-2"><FolderTree className="w-4 h-4 text-green-600"/> Detalhamento: Tetos da Matriz (Pequenos Suportes)</h4>
                    <p className="text-xs text-muted-foreground mb-3">
                       As <strong>{reguaBaseAjustesData.length} alocações</strong> abaixo terão seus tetos na Matriz atualizados para corresponder à soma de todas as horas já distribuídas ao longo da vida útil. Isso corrigirá os saldos negativos gerados pela mudança de regra (fim do infinito).
                    </p>
                    <div className="border rounded-md overflow-hidden text-xs">
                     <table className="w-full text-left">
                       <thead className="bg-muted/50">
                         <tr>
                           <th className="p-2.5 font-semibold">Consultor</th>
                           <th className="p-2.5 font-semibold">Contrato / OS</th>
                           <th className="p-2.5 text-right font-semibold">Teto Antigo</th>
                           <th className="p-2.5 text-right font-semibold">Novo Teto Real</th>
                         </tr>
                       </thead>
                       <tbody className="divide-y max-h-40 overflow-y-auto">
                         {reguaBaseAjustesData.map((r, i) => (
                           <tr key={i} className="hover:bg-muted/10">
                             <td className="p-2.5 font-medium">{r.consultorNome}</td>
                             <td className="p-2.5 flex flex-col">
                               <span>
                                 <span className="font-mono font-bold text-primary">{r.contratoCodigo}</span>
                                 {r.contratoNome && <span className="text-foreground/90 font-medium"> — {r.contratoNome}</span>}
                               </span>
                               <span className="text-amber-600 dark:text-amber-500 font-bold text-[10px]">
                                 OS: {r.osCodigo}
                               </span>
                             </td>
                             <td className="p-2.5 text-right font-mono text-red-500 line-through">{formatHoursBR(r.orcado)}</td>
                             <td className="p-2.5 text-right font-mono text-green-600 font-bold">{formatHoursBR(r.novoTeto)}</td>
                           </tr>
                         ))}
                       </tbody>
                     </table>
                   </div>
                 </div>
              )}

            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setIsReguaModalOpen(false)}>Cancelar</Button>
              <Button onClick={liquidarPassado} disabled={liquidandoRegua || (reguaAjustesData.length === 0 && reguaBaseAjustesData.length === 0)} className="bg-amber-600 hover:bg-amber-700 text-white shadow-sm">
                {liquidandoRegua ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
                Igualar e Passar a Régua
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 🌟 PALETA FLUTUANTE DE DISCIPLINAS */}
        {isPaletteOpen && (
          <div
            style={{ left: palettePos.x, top: palettePos.y }}
            className="fixed z-100 bg-card border shadow-2xl rounded-xl flex flex-col overflow-hidden w-80 max-h-[80vh] resize"
          >
            <div
              onMouseDown={handlePaletteMouseDown}
              className="bg-primary text-primary-foreground border-b p-3 flex justify-between items-center cursor-move"
            >
              <h3 className="font-bold text-sm flex items-center gap-2"><FolderTree className="w-4 h-4"/> Catálogo do Contrato</h3>
              <Button className="w-6 h-6 hover:bg-white/20 text-white" onClick={() => setPaletteOpen(false)} size="icon" variant="ghost">
                <X className="w-4 h-4"/>
              </Button>
            </div>

            <div className="p-3 border-b bg-muted/30">
               <Label className="text-xs font-bold mb-1 block">Atribuir disciplina para:</Label>
               <Select onValueChange={(v) => setPaletteTargetUserId(v)} value={paletteTargetUserId}>
                 <SelectTrigger className="bg-background h-8 text-xs"><SelectValue placeholder="Selecione..."/></SelectTrigger>
                 <SelectContent className="z-9999">
                   <SelectItem value="none">-- Apenas Gerenciar Catálogo --</SelectItem>
                   {Object.values(baseItems).map(item => {
                      const cName = consultores.find(c => c.id === item.user_id)?.nome;
                      return <SelectItem key={item.user_id} value={item.user_id}>{cName}</SelectItem>;
                   })}
                 </SelectContent>
               </Select>
               {paletteTargetUserId !== 'none' && (
                 <p className="text-[10px] text-muted-foreground mt-1.5 leading-tight">Clique em uma disciplina abaixo para inseri-la no consultor.</p>
               )}
            </div>

            <div className="flex-1 overflow-y-auto p-2 bg-muted/10">
               {catalogoDoContrato.length === 0 ? (
                 <p className="text-xs text-center text-muted-foreground py-4">Nenhuma disciplina neste contrato.</p>
               ) : (
                 catalogoDoContrato.map(ativ => (
                    <div key={ativ} className="flex items-center justify-between p-2 hover:bg-background border border-transparent hover:border-border rounded-lg group transition-colors mb-1">
                       <span 
                          className={`text-xs font-semibold flex-1 ${paletteTargetUserId !== 'none' ? 'cursor-pointer hover:text-primary' : ''}`} 
                          onClick={() => handleInsertFromPalette(ativ)}
                       >
                          {ativ}
                       </span>
                       <div className="flex gap-1 opacity-40 group-hover:opacity-100 transition-opacity">
                          <Button className="h-6 w-6 text-primary hover:bg-primary/10" onClick={() => renameContractActivity(ativ)} size="icon" variant="ghost"><Pencil className="w-3 h-3"/></Button>
                          <Button className="h-6 w-6 text-red-500 hover:bg-red-500/10" onClick={() => removeContractActivity(ativ)} size="icon" variant="ghost"><Trash2 className="w-3 h-3"/></Button>
                       </div>
                    </div>
                 ))
               )}
            </div>

            <div className="p-3 border-t bg-muted/30 flex gap-2">
               <Input onChange={(e) => setNewActivityName(e.target.value)} value={newActivityName} placeholder="Nova disciplina..." className="text-xs h-8 bg-background"/>
               <Button className="h-8 shadow-sm" onClick={handleAddActivityFromPalette} size="sm"><PlusCircle className="w-3.5 h-3.5 mr-1"/> Criar</Button>
            </div>
          </div>
        )}

        {/* Modal de confirmação antes de remover consultor da Linha de Base */}
        <AlertDialog
          open={!!consultorBaseParaRemover}
          onOpenChange={(open) => {
            if (!open) setConsultorBaseParaRemover(null)
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remover consultor da Linha de Base?</AlertDialogTitle>
              <AlertDialogDescription>
                Você está prestes a remover <strong>{consultorBaseParaRemover?.nome}</strong> da matriz
                desta Linha de Base. A alteração só será efetivada no banco quando você salvar a nova
                versão da matriz.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                className="bg-red-600 text-white hover:bg-red-700"
                onClick={() => {
                  if (consultorBaseParaRemover) {
                    removeConsultorBase(consultorBaseParaRemover.id)
                  }
                  setConsultorBaseParaRemover(null)
                }}
              >
                Remover da Matriz
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* MODAL DE EDIÇÃO RÁPIDA (COM TRAVA DE CONTRATOS/OS DO CONSULTOR E SALDO AO VIVO) */}
        <Dialog open={isModalEdicaoOpen} onOpenChange={setIsModalEdicaoOpen}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                Editar Apontamento
                {gestaoConsultor && (
                  <Badge variant="outline" className="text-[10px] font-medium">
                    {consultores.find((c) => c.id === gestaoConsultor)?.nome || 'Consultor'}
                  </Badge>
                )}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2 text-xs">
              <div className="space-y-1.5">
                <Label>Contrato <span className="text-[10px] text-muted-foreground font-normal">(alocados ao consultor)</span></Label>
                <Select value={gestaoContrato} onValueChange={(val) => { setGestaoContrato(val); setGestaoOs(''); setGestaoAtividade(''); }}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent className="z-9999">
                    {gestaoContratosDisponiveis.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.codigo} - {c.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {contratos.find(c => c.id === gestaoContrato)?.tipo === 'continuado_com_os' && (
                <div className="space-y-1.5">
                  <Label>Ordem de Serviço (OS) <span className="text-[10px] text-muted-foreground font-normal">(alocadas ao consultor)</span></Label>
                  <Select value={gestaoOs} onValueChange={(val) => { setGestaoOs(val); setGestaoAtividade(''); }}>
                    <SelectTrigger className="h-9 border-amber-500/30"><SelectValue placeholder="Selecione a OS..." /></SelectTrigger>
                    <SelectContent className="z-9999">
                      {gestaoOsDisponiveis.map(o => (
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

              {/* Card de Saldo Disponível ao Vivo para Renato/Diego decidirem com segurança */}
              {gestaoSaldos && !gestaoSaldos.isSemOs && (
                <div className={`rounded-xl border p-3 space-y-2 ${gestaoSaldos.saldoGlobal < 0 ? 'bg-red-500/10 border-red-500/30' : 'bg-primary/5 border-primary/20'}`}>
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-wider font-bold text-muted-foreground">
                    <span>Saldo Disponível no Ciclo (sem este registro)</span>
                    <span className={gestaoSaldos.saldoGlobal < 0 ? 'text-red-500' : 'text-primary'}>
                      Livre: {formatHoursBR(gestaoSaldos.saldoGlobal)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center font-mono">
                    <div className="rounded-lg bg-background/80 p-1.5 border">
                      <p className="text-[9px] uppercase text-muted-foreground">Orçado</p>
                      <p className="font-bold text-xs">{formatHoursBR(gestaoSaldos.orcadoGlobal)}</p>
                    </div>
                    <div className="rounded-lg bg-background/80 p-1.5 border">
                      <p className="text-[9px] uppercase text-muted-foreground">Consumido</p>
                      <p className="font-bold text-xs text-amber-600 dark:text-amber-400">{formatHoursBR(gestaoSaldos.gastoGlobal)}</p>
                    </div>
                    <div className="rounded-lg bg-background/80 p-1.5 border">
                      <p className="text-[9px] uppercase text-muted-foreground">Disciplina</p>
                      <p className={`font-bold text-xs ${gestaoSaldos.saldo < 0 ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {formatHoursBR(gestaoSaldos.saldo)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5"><Label>Data</Label><Input type="date" value={gestaoData} onChange={e => setGestaoData(e.target.value)} className="h-9" /></div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5"><Label>Início</Label><Input type="time" step={900} value={gestaoInicio} onChange={e => setGestaoInicio(e.target.value)} className="h-9 font-mono" /></div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label>Fim</Label>
                      <button
                        type="button"
                        onClick={() => setGestaoFim(gestaoFim === '24:00' ? '23:45' : '24:00')}
                        className={`text-[9px] font-mono px-1.5 py-0.5 rounded border transition-colors ${gestaoFim === '24:00' ? 'bg-primary text-primary-foreground border-primary' : 'text-muted-foreground hover:text-primary border-border'}`}
                        title="Definir término exatamente à meia-noite (24:00)"
                      >
                        24:00
                      </button>
                    </div>
                    {gestaoFim === '24:00' ? (
                      <div className="h-9 px-3 rounded-md border border-primary/50 bg-primary/10 text-primary font-mono font-bold flex items-center justify-between text-xs">
                        <span>24:00</span>
                        <span className="text-[9px] font-normal">fim do dia</span>
                      </div>
                    ) : (
                      <Input type="time" step={900} value={gestaoFim} onChange={e => setGestaoFim(e.target.value)} className="h-9 font-mono" />
                    )}
                  </div>
                </div>
              </div>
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
          
      </main>
    </div>
    </AdminContext.Provider>
  )
}
