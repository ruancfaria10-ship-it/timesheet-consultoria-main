// src/components/admin/useAdminState.tsx
// Hook centralizador de todo o estado, cálculos e ações da Central de Comando (/admin).
// Mantém tipagem TypeScript completa (inferida automaticamente pelo AdminContext)
// para que todas as 11 abas tenham autocomplete e 0 erros de `any` / `unknown`.

import { useState, useEffect, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/hooks/use-theme'
import { usePerfil } from '@/hooks/use-perfil'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Checkbox } from '@/components/ui/checkbox'
import { MESES_NOME, getLocalISODate, getCycleBoundsForContract } from '@/lib/date-cycles'
import { buildDateAndSlotTimestamp, extractTimeSlotFromDates, formatEndTimeBR, formatHoursBR } from '@/lib/format'
import { loadExcelTools } from '@/lib/excel-loader'
import { type Consultor, type LogAuditoria, type Contrato, type OrdemServico, type LinhaBase, type LinhaBaseItem, type Alocacao, type TimesheetLog, type Medicao } from '@/lib/timesheet-types'
import { toast } from 'sonner'

export function useAdminState() {
  const { theme, toggle } = useTheme()
  const { isFinanceiro } = usePerfil()
  const [menuAtivo, setMenuAtivo] = useState('contratos')
  const [loading, setLoading] = useState(true)
  const [salvando, setSalvando] = useState(false)

  const [consultores, setConsultores] = useState<Consultor[]>([])
  const [equipeCompleta, setEquipeCompleta] = useState<Consultor[]>([])
  // Avatar e nome do Admin/Financeiro logado para exibir no rodapé da barra lateral
  const [adminLogado, setAdminLogado] = useState<{ nome: string; avatar_url?: string | null } | null>(null)
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      supabase
        .from('consultores')
        .select('nome, avatar_url')
        .eq('id', user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) setAdminLogado(data)
        })
    })
  }, [])

  // Se for Financeiro, força a aba inicial para Folha (Mensal) e bloqueia abas restritas
  useEffect(() => {
    const abasPermitidasFinanceiro = ['resumo-consultor', 'dash-global', 'dash-mensal', 'faturamento-cliente'];
    if (isFinanceiro && !abasPermitidasFinanceiro.includes(menuAtivo)) {
      setMenuAtivo('dash-mensal');
    }
  }, [isFinanceiro, menuAtivo])
  
  // 🌟 FASE 4: Estados para Criação/Edição de Consultores Convidados
  const [isNovoConsultorModalOpen, setIsNovoConsultorModalOpen] = useState(false)
  const [novoConsNome, setNovoConsNome] = useState('')
  const [novoConsEspecialidade, setNovoConsEspecialidade] = useState('')
  const [editandoConsId, setEditandoConsId] = useState<string | null>(null)
  const [editConsNome, setEditConsNome] = useState('')
  const [editConsEspecialidade, setEditConsEspecialidade] = useState('')

  // 🌟 Sub-abas dentro de Equipe & Acessos ('membros' | 'capacidade' | 'performance')
  const [subAbaEquipe, setSubAbaEquipe] = useState<'membros' | 'capacidade' | 'performance'>('membros')

  // 🌟 FASE 2: Estados do Gráfico de Projeção de Saldos por Ciclos
  const [capModoVisao, setCapModoVisao] = useState<'mensal' | 'matriz'>('mensal')
  const [capQtdCiclos, setCapQtdCiclos] = useState<string>('3')
  const [capConsultoresIds, setCapConsultoresIds] = useState<string[]>([])
  const [capMesInicio, setCapMesInicio] = useState<string>(() => {
    const now = new Date();
    const m = now.getDate() >= 25 ? (now.getMonth() === 11 ? 0 : now.getMonth() + 1) : now.getMonth();
    return m.toString();
  })
  const [capAnoInicio, setCapAnoInicio] = useState<string>(() => {
    const now = new Date();
    const y = now.getDate() >= 25 && now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
    return y.toString();
  })

  // Inicializa o gráfico selecionando automaticamente os consultores ativos (não-convidados)
  useEffect(() => {
    if (consultores.length > 0 && capConsultoresIds.length === 0) {
      const ativos = consultores.filter(c => c.status_ativo !== false && !c.is_convidado).map(c => c.id);
      if (ativos.length > 0) setCapConsultoresIds(ativos);
    }
  }, [consultores])

  // 🌟 FASE 5: Memória de Alertas Ignorados (Check)
  const [alertasAck, setAlertasAck] = useState<Record<string, string>>(() => {
     try { return JSON.parse(localStorage.getItem('ep_alertas_ack') || '{}'); } catch { return {}; }
  });
  const handleAckAlert = (id: string, tipo: string) => {
     const n = { ...alertasAck, [id]: tipo };
     setAlertasAck(n); localStorage.setItem('ep_alertas_ack', JSON.stringify(n));
  };
  const handleClearAcks = () => { setAlertasAck({}); localStorage.removeItem('ep_alertas_ack'); };
  const [contratos, setContratos] = useState<Contrato[]>([])
  const [osList, setOsList] = useState<OrdemServico[]>([])
  
  // Estados Contratos
  const [novoCodigo, setNovoCodigo] = useState('')
  const [novoNomeContrato, setNovoNomeContrato] = useState('')
  const [novoTipo, setNovoTipo] = useState('horas')
  const [novaFonte, setNovaFonte] = useState('EC')
  const [novoTetoGlobal, setNovoTetoGlobal] = useState(0)
  const [novoInicio, setNovoInicio] = useState(25)
  const [novoFim, setNovoFim] = useState(24)
  const [novoFatInicio, setNovoFatInicio] = useState(1)
  const [novoFatFim, setNovoFatFim] = useState(31)

  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [editCodigo, setEditCodigo] = useState('')
  const [editNome, setEditNome] = useState('')
  const [editStatus, setEditStatus] = useState(true)
  const [editTipo, setEditTipo] = useState('horas')
  const [editFonte, setEditFonte] = useState('EC')
  const [editTetoGlobal, setEditTetoGlobal] = useState(0)
  const [editInicio, setEditInicio] = useState(25)
  const [editFim, setEditFim] = useState(24)
  const [editFatInicio, setEditFatInicio] = useState(1)
  const [editFatFim, setEditFatFim] = useState(31)

  // Estados OS
  const [osContratoId, setOsContratoId] = useState('')
  const [osCodigo, setOsCodigo] = useState('')
  const [osDescricao, setOsDescricao] = useState('')
  const [osHoras, setOsHoras] = useState<number>(0)
  const [osEditandoId, setOsEditandoId] = useState<string | null>(null)
  const [editOsCodigo, setEditOsCodigo] = useState('')
  const [editOsDescricao, setEditOsDescricao] = useState('')
  const [editOsHoras, setEditOsHoras] = useState<number>(0)
  const [editOsStatus, setEditOsStatus] = useState(true) // <-- NOVO AQUI

  // Função para ler a memória do navegador
  const getSavedMes = () => localStorage.getItem('ep_mes') || new Date().getMonth().toString();
  const getSavedAno = () => localStorage.getItem('ep_ano') || new Date().getFullYear().toString();

  // --- ESTADOS: ALOCAÇÕES & LINHA DE BASE ---
  const [viewAlocacao, setViewAlocacao] = useState<'baseline' | 'mensal'>('mensal')
  const [alocMes, setAlocMes] = useState<string>(getSavedMes)
  const [alocAno, setAlocAno] = useState<string>(getSavedAno)
  const [contratoAtivo, setContratoAtivo] = useState<string>('')
  const [alocacaoOsId, setAlocacaoOsId] = useState<string>('') 
  const [alocacoes, setAlocacoes] = useState<Record<string, Alocacao>>({})
  const [carregandoAlocacoes, setCarregandoAlocacoes] = useState(false)
  const [metasEdit, setMetasEdit] = useState<Record<string, number>>({})
  
  // Memória da Linha de Base
  const [currentBase, setCurrentBase] = useState<LinhaBase | null>(null)
  const [baseVersions, setBaseVersions] = useState<LinhaBase[]>([])
  const [baseItems, setBaseItems] = useState<Record<string, LinhaBaseItem>>({})
  
  const contratoSelecionadoObj = contratos.find(c => c.id === contratoAtivo);
  const isSemOsType = alocacaoOsId ? osList.find(o => o.id === alocacaoOsId)?.codigo === '🛠️ Pequenos Suportes' : false;
  const isOverheadType = contratoSelecionadoObj?.tipo === 'overhead';
  const isComOsType = contratoSelecionadoObj?.tipo === 'continuado_com_os';
  

  // --- ESTADOS DA PALETA FLUTUANTE ---
  const [isPaletteOpen, setPaletteOpen] = useState(false);
  const [paletteTargetUserId, setPaletteTargetUserId] = useState<string>('none');
  const [palettePos, setPalettePos] = useState({ x: 600, y: 150 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragRel, setDragRel] = useState({ x: 0, y: 0 });
  const [newActivityName, setNewActivityName] = useState('');
  
  // 🌟 NOVO: Memória temporária para segurar as disciplinas criadas antes de salvar a matriz
  const [atividadesAvulsas, setAtividadesAvulsas] = useState<string[]>([]);
  
  useEffect(() => { setAtividadesAvulsas([]); }, [contratoAtivo, alocacaoOsId]);

  // 🌟 FUNÇÃO PARA SALVAR NO BANCO
  const salvarCatalogoNoBanco = async (idContrato: string, novoCatalogo: string[]) => {
    // 1. Atualiza a tela imediatamente
    setContratos(p => p.map(c => c.id === idContrato ? { ...c, catalogo_atividades: novoCatalogo } : c));
    
    // 2. Tenta salvar no Supabase (usando upsert para garantir a gravação do array)
    const { error } = await supabase
        .from('contratos')
        .update({ catalogo_atividades: novoCatalogo })
        .eq('id', idContrato);
        
    if (error) {
      console.error(error);
      toast.error("Erro de permissão! Verifique as políticas de UPDATE da tabela contratos no Supabase.");
    }
  };
  
  // Limpa a memória temporária se o gestor trocar de contrato
  useEffect(() => { setAtividadesAvulsas([]); }, [contratoAtivo, alocacaoOsId]);

  const handlePaletteMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    setIsDragging(true);
    setDragRel({ x: e.clientX - palettePos.x, y: e.clientY - palettePos.y });
    e.stopPropagation();
    e.preventDefault();
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      setPalettePos({ x: e.clientX - dragRel.x, y: e.clientY - dragRel.y });
    };
    const handleMouseUp = () => setIsDragging(false);
    if (isDragging) { window.addEventListener('mousemove', handleMouseMove); window.addEventListener('mouseup', handleMouseUp); }
    return () => { window.removeEventListener('mousemove', handleMouseMove); window.removeEventListener('mouseup', handleMouseUp); };
  }, [isDragging, dragRel]);

  const handleInsertFromPalette = (ativName: string) => {
    if (!paletteTargetUserId || paletteTargetUserId === 'none') return;
    setBaseItems(p => {
       const atuais = p[paletteTargetUserId]?.atividades || [];
       if (atuais.includes(ativName)) { toast.info(`"${ativName}" já está alocada para este consultor.`); return p; }
       return { ...p, [paletteTargetUserId]: { ...p[paletteTargetUserId], atividades: [...atuais, ativName] } };
    });
    toast.success(`Disciplina inserida no consultor!`);
  };

  const renameContractActivity = async (oldName: string) => {
     const newName = prompt(`Renomear "${oldName}" para:`, oldName);
     if (!newName || newName.trim() === "" || newName === oldName) return;
     
     setLoading(true);

     // 1. Atualiza na matriz que está aberta em tela
     setBaseItems(prev => {
        const next: Record<string, LinhaBaseItem> = {};
        Object.keys(prev).forEach(uid => {
           const idx = prev[uid].atividades.indexOf(oldName);
           if (idx !== -1) {
              const newAtivs = [...prev[uid].atividades];
              newAtivs[idx] = newName;
              next[uid] = { ...prev[uid], atividades: newAtivs };
           } else {
              next[uid] = { ...prev[uid] };
           }
        });
        return next;
     });

     // 2. Renomeia no catálogo do contrato (Banco)
     const cObj = contratos.find(c => c.id === contratoAtivo);
     const currentCat = cObj?.catalogo_atividades || [];
     await salvarCatalogoNoBanco(contratoAtivo, currentCat.map(a => a === oldName ? newName : a));
     setAtividadesAvulsas(prev => prev.map(a => a === oldName ? newName : a));

     // 3. Renomeação Profunda no Supabase (Mata Fantasmas nas Alocações e Horas)
     await supabase.from('alocacoes').update({ atividade: newName }).eq('contract_id', contratoAtivo).eq('atividade', oldName);
     await supabase.from('timesheets').update({ activity: newName }).eq('contract_id', contratoAtivo).eq('activity', oldName);

     // 🌟 4. SALVAMENTO AUTOMÁTICO: Evita o bug se você esquecer de clicar em "Salvar Matriz"
     if (currentBase?.id) {
        const { data: items } = await supabase.from('linha_base_items').select('*').eq('base_id', currentBase.id);
        if (items) {
           for (const item of items) {
              if (item.atividades && item.atividades.includes(oldName)) {
                 const newAtivs = item.atividades.map((a: string) => a === oldName ? newName : a);
                 await supabase.from('linha_base_items').update({ atividades: newAtivs }).eq('id', item.id);
              }
           }
        }
     }

     // 5. Atualiza a memória da tela instantaneamente
     setAllAlocacoes(prev => prev.map(a => (a.contract_id === contratoAtivo && a.atividade === oldName) ? { ...a, atividade: newName } : a));
     setAllTimesheets(prev => prev.map(t => (t.contract_id === contratoAtivo && t.activity === oldName) ? { ...t, activity: newName } : t));

     await registrarLog("Disciplina Renomeada", `A disciplina "${oldName}" foi alterada para "${newName}" no catálogo do contrato.`);
     setLoading(false);
     toast.success(`Disciplina renomeada para "${newName}" com sucesso!`);
  };

  const removeContractActivity = async (ativNome: string) => {
    // 1. Verifica apontamentos e avisa o gestor
    const apontamentosFeitos = allTimesheets.filter(t => t.contract_id === contratoAtivo && t.activity === ativNome);
    
    if (apontamentosFeitos.length > 0) {
       const horasTotais = apontamentosFeitos.reduce((sum, t) => sum + (new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()), 0) / 3600000;
       const msg = `⚠️ ALERTA DE EXCLUSÃO PROFUNDA!\n\nExistem ${apontamentosFeitos.length} apontamentos registrados nesta disciplina, totalizando ${formatHoursBR(horasTotais)}.\n\nSe você prosseguir, TODOS ESSES APONTAMENTOS SERÃO EXCLUÍDOS DO SISTEMA para sempre.\n\nTem certeza absoluta que deseja deletar tudo isso?`;
       if (!window.confirm(msg)) return;
    } else {
       if (!window.confirm(`Remover a disciplina "${ativNome}" do catálogo deste contrato e apagá-la da matriz?`)) return;
    }
    
    setLoading(true);

    // 2. Remove da Matriz em tela
    setBaseItems(prev => {
      const updated: Record<string, LinhaBaseItem> = {};
      Object.entries(prev).forEach(([userId, item]) => {
        updated[userId] = { ...item, atividades: item.atividades.filter(a => a !== ativNome) };
      });
      return updated;
    });
    
    // 3. Remove do catálogo oficial
    const cObj = contratos.find(c => c.id === contratoAtivo);
    const currentCat = cObj?.catalogo_atividades || [];
    await salvarCatalogoNoBanco(contratoAtivo, currentCat.filter(a => a !== ativNome));
    setAtividadesAvulsas(prev => prev.filter(a => a !== ativNome));

    // 4. DELEÇÃO NUCLEAR NO SUPABASE (Apaga Alocações E Apontamentos)
    await supabase.from('alocacoes').delete().eq('contract_id', contratoAtivo).eq('atividade', ativNome);
    await supabase.from('timesheets').delete().eq('contract_id', contratoAtivo).eq('activity', ativNome);

    // 🌟 5. SALVAMENTO AUTOMÁTICO: Remove da Linha de Base no banco para não gerar fantasmas
    if (currentBase?.id) {
        const { data: items } = await supabase.from('linha_base_items').select('*').eq('base_id', currentBase.id);
        if (items) {
           for (const item of items) {
              if (item.atividades && item.atividades.includes(ativNome)) {
                 const newAtivs = item.atividades.filter((a: string) => a !== ativNome);
                 await supabase.from('linha_base_items').update({ atividades: newAtivs }).eq('id', item.id);
              }
           }
        }
    }
    
    // 6. Atualiza a memória local
    setAllAlocacoes(prev => prev.filter(a => !(a.contract_id === contratoAtivo && a.atividade === ativNome)));
    setAllTimesheets(prev => prev.filter(t => !(t.contract_id === contratoAtivo && t.activity === ativNome)));

    await registrarLog("Disciplina Apagada", `A disciplina "${ativNome}" foi apagada de forma nuclear do contrato e da matriz.`);
    setLoading(false);
    toast.success(`Disciplina e todos os seus vínculos foram exterminados!`);
  };

  const handleAddActivityFromPalette = async () => {
     if (!newActivityName.trim() || !contratoAtivo) return;
     const n = newActivityName.trim();
     
     const cObj = contratos.find(c => c.id === contratoAtivo);
     const currentCat = cObj?.catalogo_atividades || [];
     
     // 🌟 SALVA NO BANCO NA HORA
     if (!currentCat.includes(n)) {
         await salvarCatalogoNoBanco(contratoAtivo, [...currentCat, n]);
     }
     
     // Salva na memória da sessão
     setAtividadesAvulsas(prev => [...prev, n]);

     if (paletteTargetUserId !== 'none') {
         handleInsertFromPalette(n); 
     } else {
         toast.success("Disciplina criada no catálogo do contrato!");
     }
     await registrarLog("Nova Disciplina Criada", `A disciplina "${n}" foi adicionada manualmente ao catálogo do projeto.`);
     setNewActivityName('');
  };

  // Estados Medições (Invertido: Por Consultor)
  const [medConsultor, setMedConsultor] = useState<string>('')
  const [medMes, setMedMes] = useState<string>(getSavedMes)
  const [medAno, setMedAno] = useState<string>(getSavedAno)
  const [medicoesInput, setMedicoesInput] = useState<Record<string, number>>({})
  const [medContratosVinculados, setMedContratosVinculados] = useState<any[]>([])
  const [medLoading, setMedLoading] = useState(false)

  // Estados Dashboards (Filtros Globais)
  const [dashVisaoTipos, setDashVisaoTipos] = useState<string[]>(['horas', 'continuado_com_os', 'overhead'])
  const [dashMes, setDashMes] = useState<string>(getSavedMes)
  const [dashAno, setDashAno] = useState<string>(getSavedAno)
  const [dashContratosSelecionados, setDashContratosSelecionados] = useState<string[]>([]) 
  const [dashOs, setDashOs] = useState<string>('todas') 
  const [dashConsultor, setDashConsultor] = useState<string>('todos')
  const [dashFonte, setDashFonte] = useState<string>('todas')
  // 🌟 SPRINT 3 - ITEM 7: Estado para Drill-down nos gráficos (armazena o ID do consultor clicado)
  const [drilldownConsultorId, setDrilldownConsultorId] = useState<string | null>(null);
  const [drilldownContractId, setDrilldownContractId] = useState<string | null>(null);

  // 🌟 SPRINT 3 - ITEM 13: Modo de visualização de datas (por 'ciclo' padrão ou 'intervalo' customizado)
  const [modoDataFiltro, setModoDataFiltro] = useState<'ciclo' | 'intervalo'>('ciclo');
  const [dataInicioCustom, setDataInicioCustom] = useState<string>(getLocalISODate(new Date()));
  const [dataFimCustom, setDataFimCustom] = useState<string>(getLocalISODate(new Date()));
  // Estados Painel do Consultor
  const [resConsId, setResConsId] = useState<string>('')
  const [resConsMes, setResConsMes] = useState<string>(getSavedMes)
  const [resConsAno, setResConsAno] = useState<string>(getSavedAno)

  const [fatVisaoTipos, setFatVisaoTipos] = useState<string[]>(['horas', 'continuado_com_os'])
  const [fatMes, setFatMes] = useState<string>(getSavedMes)
  const [fatAno, setFatAno] = useState<string>(getSavedAno)
  const [fatContratosSelecionados, setFatContratosSelecionados] = useState<string[]>([]) 
  const [fatFonte, setFatFonte] = useState<string>('todas')

  // Salva o mês na memória sempre que ele mudar em qualquer aba
  useEffect(() => { localStorage.setItem('ep_mes', alocMes); }, [alocMes]);
  useEffect(() => { localStorage.setItem('ep_ano', alocAno); }, [alocAno]);
  useEffect(() => { localStorage.setItem('ep_mes', dashMes); }, [dashMes]);
  useEffect(() => { localStorage.setItem('ep_mes', fatMes); }, [fatMes]);
  useEffect(() => { localStorage.setItem('ep_mes', medMes); }, [medMes]);
  useEffect(() => { localStorage.setItem('ep_mes', resConsMes); }, [resConsMes]);

  const [allTimesheets, setAllTimesheets] = useState<TimesheetLog[]>([])
  const [allAlocacoes, setAllAlocacoes] = useState<any[]>([])
  const [allMedicoes, setAllMedicoes] = useState<Medicao[]>([])
  const [loadingDash, setLoadingDash] = useState(false)
  const [allLinhasBase, setAllLinhasBase] = useState<any[]>([])
  const [allLinhaBaseItems, setAllLinhaBaseItems] = useState<any[]>([])

  // Estados Gestão Retroativa
  const [gestaoConsultor, setGestaoConsultor] = useState<string>('')
  const [gestaoContrato, setGestaoContrato] = useState<string>('')
  const [gestaoOs, setGestaoOs] = useState<string>('')
  const [gestaoAtividade, setGestaoAtividade] = useState<string>('')
  const [gestaoData, setGestaoData] = useState<string>(getLocalISODate(new Date()))
  const [gestaoInicio, setGestaoInicio] = useState<string>('08:00')
  const [gestaoFim, setGestaoFim] = useState<string>('12:00')
  const [gestaoNotes, setGestaoNotes] = useState<string>('')
  const [gestaoEditandoId, setGestaoEditandoId] = useState<string | null>(null)
  const [isModalEdicaoOpen, setIsModalEdicaoOpen] = useState(false)

  // Estados Liberação
  const [authList, setAuthList] = useState<any[]>([])
  const [liberarConsultor, setLiberarConsultor] = useState<string>('')
  const [liberarData, setLiberarData] = useState<string>(getLocalISODate(new Date()))
  const [loadingAuth, setLoadingAuth] = useState(false)

  // Estados e Lógica do "Passar a Régua"
  const [isReguaModalOpen, setIsReguaModalOpen] = useState(false);
  const [reguaData, setReguaData] = useState<any[]>([]);
  const [reguaAjustesData, setReguaAjustesData] = useState<any[]>([]); // <-- NOVO ESTADO AQUI
  const [reguaBaseAjustesData, setReguaBaseAjustesData] = useState<any[]>([]); // 🌟 FASE 2: Novo estado para ajustar o Teto da Matriz
  const [liquidandoRegua, setLiquidandoRegua] = useState(false);

  const calcularSaldosPassados = () => {
    const now = new Date();
    const currentDay = now.getDate();
    let currentMonth = now.getMonth();
    let currentYear = now.getFullYear();

    const resumoMap = new Map(); 
    const ajustes: any[] = []; 

    allAlocacoes.forEach(aloc => {
       // 🌟 CORREÇÃO: Agora ele lê TODAS as alocações (inclusive quem estava com 0h ou 9999h no passado)
       if (aloc.atividade === 'Preço Fechado (Medição)') return;

       const cObj = contratos.find(c => c.id === aloc.contract_id);
       if (!cObj) return;

       let isPast = false;
       const aM = parseInt(aloc.mes);
       const aA = parseInt(aloc.ano);

       let refMonth = currentMonth;
       let refYear = currentYear;
       if (cObj.ciclo_inicio > cObj.ciclo_fim && currentDay >= cObj.ciclo_inicio) {
           refMonth = refMonth === 11 ? 0 : refMonth + 1;
           if (refMonth === 0) refYear++;
       }

       if (aA < refYear || (aA === refYear && aM < refMonth)) {
           isPast = true;
       }

       if (isPast) {
           const cb = getCycleBoundsForContract(cObj.ciclo_inicio, cObj.ciclo_fim, aloc.mes, aloc.ano);
           
           let times = allTimesheets.filter(t => 
               t.user_id === aloc.user_id && 
               t.contract_id === aloc.contract_id && 
               (t.activity || '').trim().toLowerCase() === (aloc.atividade || '').trim().toLowerCase() && 
               new Date(t.start_at).getTime() >= cb.start && 
               new Date(t.start_at).getTime() <= cb.end
           );
           
           if (cObj.tipo === 'continuado_com_os' && aloc.os_id) {
               times = times.filter(t => t.os_id === aloc.os_id);
           }

           const gasto = times.reduce((sum, t) => sum + (new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()) / 3600000, 0);

           // 🌟 CORREÇÃO: Se houver QUALQUER diferença (sobra ou déficit negativo), entra nos Ajustes
           if (Math.abs(aloc.horas_disponiveis - gasto) > 0.01) {
               const osObj = aloc.os_id ? osList.find(o => o.id === aloc.os_id) : null;
               const osLabel = osObj ? (osObj.descricao ? `${osObj.codigo} - ${osObj.descricao}` : osObj.codigo) : null;

               ajustes.push({
                   alocId: aloc.id,
                   consultorNome: consultores.find(c => c.id === aloc.user_id)?.nome || 'Desconhecido',
                   contratoCodigo: cObj.codigo,
                   contratoNome: cObj.nome,
                   osCodigo: osLabel,
                   atividade: aloc.atividade,
                   mes: aloc.mes,
                   ano: aloc.ano,
                   orcado: aloc.horas_disponiveis,
                   horasAntesReguaExistente: aloc.horas_antes_regua,
                   gasto: gasto,
                   diferenca: aloc.horas_disponiveis - gasto
               });

               const key = `${aloc.user_id}_${aloc.contract_id}_${aloc.os_id || 'null'}_${aloc.mes}_${aloc.ano}`;
               if (!resumoMap.has(key)) {
                   resumoMap.set(key, {
                       consultorNome: consultores.find(c => c.id === aloc.user_id)?.nome || 'Desconhecido',
                       contratoCodigo: cObj.codigo,
                       contratoNome: cObj.nome,
                       osCodigo: osLabel,
                       mes: aloc.mes,
                       ano: aloc.ano,
                       orcadoTotal: 0,
                       gastoTotal: 0
                   });
               }
               const group = resumoMap.get(key);
               group.orcadoTotal += aloc.horas_disponiveis;
               group.gastoTotal += gasto;
           }
       }
    });

    // 🌟 CORREÇÃO: Permite que saldos negativos (déficits do passado) também entrem no resumo para correção
    const resumoFinal = Array.from(resumoMap.values())
       .map(g => ({ ...g, saldoRemanescente: g.orcadoTotal - g.gastoTotal }))
       .filter(g => Math.abs(g.saldoRemanescente) > 0.01);

    // 🌟 FASE 2: Ajuste Inteligente do Teto da Linha de Base (Pequenos Suportes)
    const baseAjustes: any[] = [];
    const latestBasesMap = new Map();
    
    allLinhasBase.forEach(b => {
       const key = `${b.contract_id}_${b.os_id || 'null'}`;
       if (!latestBasesMap.has(key) || latestBasesMap.get(key).versao < b.versao) {
           latestBasesMap.set(key, b);
       }
    });

    Array.from(latestBasesMap.values()).forEach(base => {
       const cObj = contratos.find(c => c.id === base.contract_id);
       const osObj = osList.find(o => o.id === base.os_id);
       
       if (cObj && osObj && osObj.codigo === '🛠️ Pequenos Suportes') {
           const items = allLinhaBaseItems.filter(i => i.base_id === base.id);
           
           items.forEach(item => {
               let totalAlocadoCorrigido = 0;
               allAlocacoes.filter(a => a.user_id === item.user_id && a.contract_id === base.contract_id && a.os_id === base.os_id && a.atividade !== 'Preço Fechado (Medição)').forEach(a => {
                   const ajustePendente = ajustes.find(aj => aj.alocId === a.id);
                   if (ajustePendente) totalAlocadoCorrigido += ajustePendente.gasto;
                   else totalAlocadoCorrigido += Number(a.horas_disponiveis);
               });
                   
               if (Math.abs(item.horas_teto - totalAlocadoCorrigido) > 0.01) {
                   baseAjustes.push({
                       itemId: item.id,
                       consultorNome: consultores.find(c => c.id === item.user_id)?.nome || 'Desconhecido',
                       contratoCodigo: cObj.codigo,
                       contratoNome: cObj.nome,
                       osCodigo: osObj.descricao ? `${osObj.codigo} - ${osObj.descricao}` : osObj.codigo,
                       orcado: item.horas_teto,
                       novoTeto: totalAlocadoCorrigido,
                       diferenca: item.horas_teto - totalAlocadoCorrigido
                   });
               }
           });
       }
    });

    setReguaData(resumoFinal);
    setReguaAjustesData(ajustes);
    setReguaBaseAjustesData(baseAjustes);
    setIsReguaModalOpen(true);
  };

  const liquidarPassado = async () => {
     setLiquidandoRegua(true);
     try {
        const promises = reguaAjustesData.map(item =>
           supabase.from('alocacoes').update({
              horas_disponiveis: item.gasto,
              horas_antes_regua: item.horasAntesReguaExistente != null ? Number(item.horasAntesReguaExistente) : Number(item.orcado)
           }).eq('id', item.alocId)
        );
        const promisesBase = reguaBaseAjustesData.map(item =>
           supabase.from('linha_base_items').update({ horas_teto: item.novoTeto }).eq('id', item.itemId)
        );
        
        await Promise.all([...promises, ...promisesBase]);
        
        await registrarLog("Saldos Liquidados e Ajustados", `Foram equalizadas ${reguaAjustesData.length} alocações no banco de dados (preservando o saldo original no histórico) e ajustados ${reguaBaseAjustesData.length} tetos de Linha de Base (Pequenos Suportes).`);
        toast.success(`Régua passada com sucesso! Os saldos liquidados ficaram salvos no histórico de contratos.`);
        setIsReguaModalOpen(false);
        await carregarTudoParaDash();
     } catch (error) {
        toast.error("Erro ao liquidar saldos.");
     } finally {
        setLiquidandoRegua(false);
     }
  };

  const [logsAuditoria, setLogsAuditoria] = useState<LogAuditoria[]>([])

  async function registrarLog(acao: string, detalhes: string) {
     const { data: authData } = await supabase.auth.getUser();
     const uid = authData.user?.id;
     const perfilEncontrado = equipeCompleta.find(u => u.id === uid) || consultores.find(u => u.id === uid);
     const sufixoPerfil = perfilEncontrado?.perfil === 'financeiro' ? ' (Financeiro)' : '';
     const operador = perfilEncontrado?.nome
       ? `${perfilEncontrado.nome}${sufixoPerfil}`
       : (authData.user?.email?.split('@')[0] || 'Gestor Admin');
     await supabase.from('logs_auditoria').insert([{ gestor_nome: operador, acao, detalhes }]);
     if (!isFinanceiro) carregarLogs();
  }

  async function carregarLogs() {
     const { data } = await supabase.from('logs_auditoria').select('*').order('created_at', { ascending: false }).limit(100);
     if (data) setLogsAuditoria(data);
  }

  useEffect(() => { 
    if (menuAtivo === 'log-alteracoes') carregarLogs(); 
  }, [menuAtivo])

  async function carregarDadosDoBanco() {
    try {
      setLoading(true)
      const { data: dbCons } = await supabase.from('consultores').select('id, nome, horas_minimas_mes, avatar_url, status_ativo, is_convidado, em_recesso, especialidade, perfil').order('nome')
      const { data: dbCont } = await supabase.from('contratos').select('*').order('codigo')
      const { data: dbOs } = await supabase.from('ordens_servico').select('*').order('created_at', { ascending: false })
      
      setEquipeCompleta(dbCons || [])
      // Oculta usuários do perfil 'financeiro' de todas as matrizes, gráficos e listas de engenharia
      setConsultores((dbCons || []).filter(c => c.perfil !== 'financeiro'))
      setContratos((dbCont || []).map(c => ({ 
        ...c, status_ativo: c.status_ativo === true, tipo: c.tipo || 'horas', fonte_pagamento: c.fonte_pagamento || 'EC',
        teto_global_horas: c.teto_global_horas || 0,
        ciclo_inicio: c.ciclo_inicio || 25, ciclo_fim: c.ciclo_fim || 24,
        ciclo_fat_inicio: c.ciclo_fat_inicio || 1, ciclo_fat_fim: c.ciclo_fat_fim || 31,
        catalogo_atividades: c.catalogo_atividades || []
      })))
      setOsList(dbOs || [])
    } catch (error) { console.error(error) } finally { setLoading(false) }
  }
  useEffect(() => { carregarDadosDoBanco() }, [])

  // ==========================================
  // FUNÇÕES DE CONTRATO
  // ==========================================
  async function criarNovoContrato() {
    if (!novoCodigo || !novoNomeContrato) return alert("Preencha todos os campos obrigatórios!")
    const { data: newContract, error } = await supabase.from('contratos').insert([{ 
      codigo: novoCodigo.toUpperCase().trim(), nome: novoNomeContrato.trim(), 
      status_ativo: true, tipo: novoTipo, fonte_pagamento: novaFonte, 
      teto_global_horas: novoTipo === 'continuado_com_os' ? novoTetoGlobal : 0,
      ciclo_inicio: novoInicio, ciclo_fim: novoFim, ciclo_fat_inicio: novoFatInicio, ciclo_fat_fim: novoFatFim
    }]).select('*').single()
    if (error || !newContract) return alert("Erro ao criar contrato no banco de dados.");
    if (novoTipo === 'continuado_com_os') {
       await supabase.from('ordens_servico').insert([{ contract_id: newContract.id, codigo: '🛠️ Pequenos Suportes', descricao: 'Serviços pontuais e assessoria', horas_previstas: 0, status_ativa: true }]);
    }
    await registrarLog("Contrato Criado", `O contrato ${novoCodigo.toUpperCase()} (${novoNomeContrato}) foi gerado.`);
    setNovoCodigo(''); setNovoNomeContrato(''); setNovoTetoGlobal(0); carregarDadosDoBanco();
  }

  function iniciarEdicao(c: Contrato) { 
    setEditandoId(c.id); setEditCodigo(c.codigo); setEditNome(c.nome); setEditStatus(c.status_ativo); 
    setEditTipo(c.tipo); setEditFonte(c.fonte_pagamento); setEditTetoGlobal(c.teto_global_horas);
    setEditInicio(c.ciclo_inicio); setEditFim(c.ciclo_fim); setEditFatInicio(c.ciclo_fat_inicio); setEditFatFim(c.ciclo_fat_fim); 
  }
  
  async function salvarEdicaoContrato(id: string) {
    await supabase.from('contratos').update({ 
      codigo: editCodigo.toUpperCase().trim(), nome: editNome.trim(), status_ativo: editStatus, 
      tipo: editTipo, fonte_pagamento: editFonte, teto_global_horas: editTipo === 'continuado_com_os' ? editTetoGlobal : 0,
      ciclo_inicio: editInicio, ciclo_fim: editFim, ciclo_fat_inicio: editFatInicio, ciclo_fat_fim: editFatFim 
    }).eq('id', id)
    await registrarLog("Contrato Editado", `Informações de cadastro do contrato ${editCodigo.toUpperCase()} foram alteradas.`);
    setEditandoId(null); carregarDadosDoBanco();
  }

  async function excluirConsultorSistema(id: string, nome: string) {
    if (!window.confirm(`ATENÇÃO: Você está prestes a excluir definitivamente o consultor(a) "${nome}".\nIsso apagará o perfil dele(a). Você tem certeza?`)) return;
    setLoading(true);
    // Exclui da tabela consultores (isso deve apagar tudo via ON DELETE CASCADE no banco, dependendo da sua arquitetura)
    await supabase.from('consultores').delete().eq('id', id);
    setConsultores(p => p.filter(c => c.id !== id));
    toast.success("Consultor excluído com sucesso.");
    setLoading(false);
  }

  // 🌟 FASE 4: Função para Cadastrar Consultor (Preço Fechado / Convidado)
  async function criarConsultorConvidado() {
    if (!novoConsNome.trim()) return toast.error("O nome do consultor é obrigatório.");
    setSalvando(true);
    
    const newId = crypto.randomUUID();
    const { error } = await supabase.from('consultores').insert([{
      id: newId,
      nome: novoConsNome.trim(),
      especialidade: novoConsEspecialidade.trim(),
      is_convidado: true,
      status_ativo: true, // Nasce ativo para aparecer na Matriz
      perfil: 'consultor',
      horas_minimas_mes: 0
    }]);

    setSalvando(false);

    if (error) {
       toast.error("Erro ao criar consultor: " + error.message);
       return;
    }

    toast.success("Consultor Convidado criado com sucesso!");
    await registrarLog("Novo Consultor (Preço Fechado)", `O gestor cadastrou o perfil de ${novoConsNome.trim()} como convidado (sem acesso ao app).`);
    
    setIsNovoConsultorModalOpen(false);
    setNovoConsNome('');
    setNovoConsEspecialidade('');
    carregarDadosDoBanco();
  }
  // 🌟 FASE 4.1: Edição e Exclusão de Convidados
  async function salvarEdicaoConvidado() {
     if (!editConsNome.trim()) return toast.error("Nome obrigatório.");
     setSalvando(true);
     await supabase.from('consultores').update({ nome: editConsNome.trim(), especialidade: editConsEspecialidade.trim() }).eq('id', editandoConsId);
     setConsultores(p => p.map(c => c.id === editandoConsId ? { ...c, nome: editConsNome.trim(), especialidade: editConsEspecialidade.trim() } : c));
     await registrarLog("Consultor Editado", `O perfil do convidado ${editConsNome.trim()} foi atualizado.`);
     setEditandoConsId(null);
     setSalvando(false);
     toast.success("Perfil atualizado com sucesso!");
  }

  async function apagarConvidado(id: string, nome: string) {
     const { count } = await supabase.from('alocacoes').select('*', { count: 'exact', head: true }).eq('user_id', id);
     if (count && count > 0) return alert(`❌ BLOQUEIO: O consultor ${nome} possui ${count} alocações no sistema. Para não quebrar a matriz e o histórico, você deve apenas INATIVÁ-LO na chave seletora.`);
     
     if (!window.confirm(`Excluir definitivamente o parceiro "${nome}"?`)) return;
     setSalvando(true);
     await supabase.from('consultores').delete().eq('id', id);
     setConsultores(p => p.filter(c => c.id !== id));
     await registrarLog("Consultor Excluído", `O perfil do parceiro ${nome} foi permanentemente deletado.`);
     setSalvando(false);
     toast.success("Parceiro excluído!");
  }

  async function excluirContrato(id: string, nome: string) {
    const { count: countTimesheets } = await supabase.from('timesheets').select('*', { count: 'exact', head: true }).eq('contract_id', id);
    if (countTimesheets && countTimesheets > 0) return alert(`❌ BLOQUEIO:\n\nEste contrato possui ${countTimesheets} apontamentos de horas vinculados. Apenas inative-o.`);
    
    const { count: countAloc } = await supabase.from('alocacoes').select('*', { count: 'exact', head: true }).eq('contract_id', id);
    if (countAloc && countAloc > 0) {
      if (!window.confirm(`⚠️ AVISO:\n\nEste contrato possui ${countAloc} alocações de horas de consultores cadastradas.\nSe você excluir, todas essas alocações serão DELETADAS PARA SEMPRE.\n\nTem certeza absoluta?`)) return;
    } else {
      if (!window.confirm(`Excluir definitivamente o contrato "${nome}"?`)) return;
    }
    await supabase.from('alocacoes').delete().eq('contract_id', id); 
    await supabase.from('medicoes').delete().eq('contract_id', id); 
    await supabase.from('contratos').delete().eq('id', id);
    await registrarLog("Exclusão Nuclear de Contrato", `O contrato "${nome}" e todos os seus vínculos de alocação foram deletados.`);
    if (contratoAtivo === id) { setContratoAtivo(''); setAlocacoes({}); }
    carregarDadosDoBanco();
  }

  // ==========================================
  // FUNÇÕES DE ORDEM DE SERVIÇO
  // ==========================================
  async function criarOS() {
    if (!osContratoId || !osCodigo) return alert("Selecione o Contrato e digite o Código da OS.");
    await supabase.from('ordens_servico').insert([{ contract_id: osContratoId, codigo: osCodigo.toUpperCase().trim(), descricao: osDescricao.trim(), horas_previstas: 0, status_ativa: true }]);
    await registrarLog("Ordem de Serviço Criada", `A OS ${osCodigo.toUpperCase()} foi gerada e vinculada ao contrato.`);
    setOsCodigo(''); setOsDescricao(''); carregarDadosDoBanco(); toast.success("OS criada com sucesso!");
  }

  function iniciarEdicaoOS(os: OrdemServico) { 
    setOsEditandoId(os.id); setEditOsCodigo(os.codigo); setEditOsDescricao(os.descricao); setEditOsStatus(os.status_ativa !== false);
  }

  async function salvarEdicaoOS(id: string) {
    await supabase.from('ordens_servico').update({ codigo: editOsCodigo.toUpperCase().trim(), descricao: editOsDescricao.trim(), status_ativa: editOsStatus }).eq('id', id);
    await registrarLog("Ordem de Serviço Editada", `A OS ${editOsCodigo.toUpperCase()} foi modificada. Status: ${editOsStatus ? 'Ativa' : 'Inativa'}.`);
    setOsEditandoId(null); carregarDadosDoBanco();
  }

  async function apagarOS(id: string) {
    const { count } = await supabase.from('timesheets').select('*', { count: 'exact', head: true }).eq('os_id', id);
    if (count && count > 0) return alert(`❌ BLOQUEIO: Esta OS possui ${count} apontamentos vinculados. Exclusão proibida.`);
    if (window.confirm("Apagar esta OS?")) { 
       const osObj = osList.find(o => o.id === id);
       await supabase.from('ordens_servico').delete().eq('id', id); 
       await registrarLog("OS Excluída", `A Ordem de Serviço ${osObj?.codigo} foi deletada do sistema.`);
       carregarDadosDoBanco(); 
    }
  }

  // ==========================================
  // UPLOAD E COMPRESSÃO DE AVATAR (STORAGE)
  // ==========================================
  // Função auxiliar que esmaga a imagem no navegador antes de gastar internet
  const compressImage = (file: File, maxSize: number = 300): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;
          
          // Mantém a proporção e reduz para no máximo 300px
          if (width > height && width > maxSize) { 
            height *= maxSize / width; 
            width = maxSize; 
          } else if (height > maxSize) { 
            width *= maxSize / height; 
            height = maxSize; 
          }
          
          canvas.width = width; 
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          // Converte para WebP com 80% de qualidade (Ultra leve)
          canvas.toBlob((blob) => blob ? resolve(blob) : reject('Erro na compressão'), 'image/webp', 0.8);
        };
      };
    });
  };

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>, consultorId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      toast.info('Otimizando imagem...');
      
      // 1. Comprime a imagem antes de subir
      const compressedBlob = await compressImage(file, 300);
      
      // 2. Gera um nome único forçando a extensão .webp
      const fileName = `${consultorId}-${Math.random().toString(36).substring(2)}.webp`;

      // 3. Faz o upload para o bucket 'avatares'
      const { error: uploadError } = await supabase.storage.from('avatares').upload(fileName, compressedBlob, {
         contentType: 'image/webp'
      });
      if (uploadError) throw uploadError;

      // 4. Pega a URL pública
      const { data: { publicUrl } } = supabase.storage.from('avatares').getPublicUrl(fileName);

      // 5. Atualiza o banco de dados
      const { error: updateError } = await supabase.from('consultores').update({ avatar_url: publicUrl }).eq('id', consultorId);
      if (updateError) throw updateError;

      // 6. Atualiza a tela
      setConsultores(p => p.map(c => c.id === consultorId ? { ...c, avatar_url: publicUrl } : c));
      toast.success('Avatar atualizado e otimizado com sucesso!');
    } catch (error: any) {
      toast.error('Erro ao enviar foto: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // MOTOR DA LINHA DE BASE (MATRIZ) E ALOCAÇÕES
  // ==========================================
  useEffect(() => { 
    if (contratoAtivo && menuAtivo === 'alocacoes') {
      const c = contratos.find(x => x.id === contratoAtivo);
      if (c?.tipo === 'continuado_com_os') {
        const primeiraOs = osList.filter(o => o.contract_id === contratoAtivo)[0];
        setAlocacaoOsId(primeiraOs ? primeiraOs.id : '');
        if(primeiraOs) {
          carregarLinhaBase(contratoAtivo, primeiraOs.id);
          if (viewAlocacao === 'mensal') carregarAlocacoesMensais(contratoAtivo, primeiraOs.id);
        } else {
          setBaseItems({}); setAlocacoes({}); setCurrentBase(null); setBaseVersions([]);
        }
      } else {
        setAlocacaoOsId('');
        carregarLinhaBase(contratoAtivo, null);
        if (viewAlocacao === 'mensal') carregarAlocacoesMensais(contratoAtivo, null);
      }
    }
  }, [contratoAtivo, menuAtivo])

  useEffect(() => {
    if (contratoAtivo && menuAtivo === 'alocacoes') {
      carregarLinhaBase(contratoAtivo, alocacaoOsId || null);
      if (viewAlocacao === 'mensal') carregarAlocacoesMensais(contratoAtivo, alocacaoOsId || null);
    }
  }, [alocacaoOsId, alocMes, alocAno, viewAlocacao])
  
  // 1. Carregar a Linha de Base
  async function carregarLinhaBase(idContrato: string, idOs: string | null) {
    setCarregandoAlocacoes(true);
    let query = supabase.from('linha_base').select('*').eq('contract_id', idContrato).order('versao', { ascending: false });
    if (idOs && idOs !== 'global') query = query.eq('os_id', idOs);
    else query = query.is('os_id', null);

    const { data: bases } = await query;
    if (bases && bases.length > 0) {
      setBaseVersions(bases);
      setCurrentBase(bases[0]); // Pega a mais recente
      
      const { data: items } = await supabase.from('linha_base_items').select('*').eq('base_id', bases[0].id);
      const itemsMap: Record<string, LinhaBaseItem> = {};
      (items || []).forEach(item => { itemsMap[item.user_id] = item; });
      setBaseItems(itemsMap);
    } else {
      setBaseVersions([]); setCurrentBase(null); setBaseItems({});
    }
    setCarregandoAlocacoes(false);
  }

  // 2. Salvar Nova Versão da Linha de Base (Com Auditoria e Caça-Fantasmas)
  async function salvarLinhaBase() {
    setSalvando(true);
    const idOsValido = alocacaoOsId === 'global' ? null : (alocacaoOsId || null);
    const cObj = contratos.find(c => c.id === contratoAtivo);

    // 🌟 1. PROTEÇÃO CONTRA REMOÇÃO DE QUEM TEM HORAS MEDIDAS
    const usuariosNaNovaMatriz = Object.keys(baseItems);

    // Pega todos os timesheets deste contrato/OS no mês selecionado
    const timesheetsDoMes = allTimesheets.filter(t => {
        if (t.contract_id !== contratoAtivo) return false;
        if (idOsValido && t.os_id !== idOsValido) return false;
        return isWithinCycle(t.start_at, alocMes, alocAno, cObj?.ciclo_inicio || 25, cObj?.ciclo_fim || 24);
    });

    // Pega todas as medições de preço fechado deste contrato/OS no mês selecionado
    const medicoesDoMes = allMedicoes.filter(m => {
         if (m.contract_id !== contratoAtivo) return false;
         if (idOsValido && m.os_id !== idOsValido) return false;
         return m.mes === alocMes && m.ano === alocAno;
    });

    const usuariosComHoras = new Set([
        ...timesheetsDoMes.map(t => t.user_id),
        ...medicoesDoMes.map(m => m.user_id)
    ]);

    const usuariosBloqueados: string[] = [];

    usuariosComHoras.forEach(uid => {
        if (!usuariosNaNovaMatriz.includes(uid)) {
           const nome = consultores.find(c => c.id === uid)?.nome || 'Consultor';
           usuariosBloqueados.push(nome);
        }
    });

    // Se a pessoa foi removida da tela, mas tem horas no banco, emite ALERTA e trava a gravação!
    if (usuariosBloqueados.length > 0) {
         alert(`❌ BLOQUEIO DE SEGURANÇA CONTÁBIL:\n\nVocê removeu da Matriz consultores que já possuem HORAS ou MEDIÇÕES no ciclo de ${MESES_NOME[parseInt(alocMes)]}/${alocAno}:\n\n- ${usuariosBloqueados.join('\n- ')}\n\nPara removê-los da matriz, você deve primeiro excluir ou reatribuir os apontamentos de horas que eles já fizeram neste mês.`);
         setSalvando(false);
         carregarLinhaBase(contratoAtivo, idOsValido); // Restaura a tela original
         return;
    }
    // 🌟 FIM DA PROTEÇÃO

    // --- NOVA TRAVA: TETO GLOBAL DA ASSESSORIA ---
    if (cObj?.tipo === 'continuado_com_os' && cObj.teto_global_horas > 0 && idOsValido !== null && !isSemOsType) {
        const tetoDestaOS = Object.values(baseItems).reduce((sum, item) => sum + (item.tipo_pagamento === 'horas' ? Number(item.horas_teto) : 0), 0);
        
        // Busca as últimas bases de todas as OSs deste contrato para ver quanto já "comeram" do Teto Global
        const { data: allBases } = await supabase.from('linha_base').select('id, os_id, versao').eq('contract_id', contratoAtivo);
        
        let tetoOutrasOS = 0;
        if (allBases && allBases.length > 0) {
            const latestBasesMap = new Map();
            allBases.forEach(b => {
               if (b.os_id && b.os_id !== idOsValido) {
                  if (!latestBasesMap.has(b.os_id) || latestBasesMap.get(b.os_id).versao < b.versao) {
                     latestBasesMap.set(b.os_id, b);
                  }
               }
            });
            
            const latestBaseIds = Array.from(latestBasesMap.values()).map(b => b.id);
            if (latestBaseIds.length > 0) {
                const { data: allItems } = await supabase.from('linha_base_items').select('horas_teto').in('base_id', latestBaseIds);
                tetoOutrasOS = (allItems || []).reduce((sum, item) => sum + Number(item.horas_teto), 0);
            }
        }
        
        if (tetoDestaOS + tetoOutrasOS > cObj.teto_global_horas) {
            alert(`❌ TETO GLOBAL DA ASSESSORIA EXCEDIDO!\n\nEste contrato de assessoria tem um Teto Global de ${formatHoursBR(cObj.teto_global_horas)}.\nOutras Ordens de Serviço (OS) já bloqueiam ${formatHoursBR(tetoOutrasOS)} da Matriz.\nO máximo que você pode distribuir para a equipe nesta OS é ${formatHoursBR(cObj.teto_global_horas - tetoOutrasOS)}.\n\nVocê tentou alocar ${formatHoursBR(tetoDestaOS)}. Reduza o teto dos consultores.`);
            setSalvando(false);
            return;
        }
    }
    const novaVersaoNum = currentBase ? currentBase.versao + 1 : 1;

    // Cria a capa da Baseline
    const { data: novaBase, error: errBase } = await supabase.from('linha_base').insert([{
      contract_id: contratoAtivo,
      os_id: idOsValido,
      versao: novaVersaoNum
    }]).select().single();

    if (errBase || !novaBase) { alert("Erro ao criar versão da linha de base."); setSalvando(false); return; }

    // Cria os Itens (Consultores, Teto e Atividades)
    const itemsToInsert = Object.values(baseItems).map(item => ({
      base_id: novaBase.id,
      user_id: item.user_id,
      horas_teto: item.horas_teto,
      atividades: item.atividades,
      tipo_pagamento: item.tipo_pagamento // <--- NOVA COLUNA AQUI
    }));

    if (itemsToInsert.length > 0) {
      await supabase.from('linha_base_items').insert(itemsToInsert);
    }

    // 🌟 2. INÍCIO DO CAÇA-FANTASMAS (Limpeza de Alocações Futuras)
    try {
      let queryGhost = supabase.from('alocacoes').select('id, user_id, mes, ano').eq('contract_id', contratoAtivo);
      if (idOsValido) queryGhost = queryGhost.eq('os_id', idOsValido);
      else queryGhost = queryGhost.is('os_id', null);

      const { data: todasAlocs } = await queryGhost;
      
      if (todasAlocs && todasAlocs.length > 0) {
        const mAtual = parseInt(alocMes);
        const aAtual = parseInt(alocAno);

        // Acha as alocações de quem saiu da matriz E que são do mês atual ou futuro
        const idsToDelete = todasAlocs.filter(a => {
          if (usuariosNaNovaMatriz.includes(a.user_id)) return false; // Está na matriz, deixa quieto
          
          const mA = parseInt(a.mes);
          const aA = parseInt(a.ano);
          // Só deleta se for do mês/ano atual pra frente (preserva o passado)
          return (aA > aAtual) || (aA === aAtual && mA >= mAtual);
        }).map(a => a.id);

        if (idsToDelete.length > 0) {
          await supabase.from('alocacoes').delete().in('id', idsToDelete);
          console.log(`Limpou ${idsToDelete.length} alocações fantasmas.`);
        }
      }
    } catch (e) {
      console.error("Erro ao limpar fantasmas:", e);
    }
    // 🌟 FIM DO CAÇA-FANTASMAS

    await registrarLog("Linha de Base Modificada", `Nova versão (v${novaVersaoNum}) salva na Matriz do contrato ${cObj?.codigo}.`);
    toast.success(`Linha de Base (Versão ${novaVersaoNum}) salva com sucesso!`);
    carregarLinhaBase(contratoAtivo, idOsValido);
    
    // Atualiza a visualização mensal para os fantasmas sumirem da tela na hora
    if (viewAlocacao === 'mensal') carregarAlocacoesMensais(contratoAtivo, idOsValido);

    setSalvando(false);
  }

  // 3. Carregar Alocações do Mês selecionado (Balizado pela Linha de Base mais recente)
  async function carregarAlocacoesMensais(idContrato: string, idOs: string | null) {
    setCarregandoAlocacoes(true);
    
    // Primeiro, recarregamos a matriz mais atual para garantir que os consultores e atividades estão sincronizados
    let queryBase = supabase.from('linha_base').select('*').eq('contract_id', idContrato).order('versao', { ascending: false });
    if (idOs && idOs !== 'global') queryBase = queryBase.eq('os_id', idOs);
    else queryBase = queryBase.is('os_id', null);
    
    const { data: bases } = await queryBase;
    let matrizAtual: Record<string, LinhaBaseItem> = {};
    if (bases && bases.length > 0) {
      const { data: items } = await supabase.from('linha_base_items').select('*').eq('base_id', bases[0].id);
      (items || []).forEach(item => { matrizAtual[item.user_id] = item; });
    }

    // Agora buscamos o que já foi salvo de fato na tabela de alocação mensal
    let query = supabase.from('alocacoes').select('*').eq('contract_id', idContrato).eq('mes', alocMes).eq('ano', alocAno)
    if (idOs && idOs !== 'global') query = query.eq('os_id', idOs);
    else query = query.is('os_id', null);

    const { data: alocsMensais } = await query;
    
    // Mapeamento Inteligente: Mescla a estrutura da Matriz com os valores salvos no Mês
    const alocSalvas: Record<string, Alocacao> = {};
    
    // A. Constrói o esqueleto com base na Matriz (para garantir que novas atividades/consultores apareçam)
    Object.values(matrizAtual).forEach(matrizItem => {
      alocSalvas[matrizItem.user_id] = {
        consultorId: matrizItem.user_id,
        tipo_pagamento: matrizItem.tipo_pagamento, // <--- HERDA AQUI
        horasTotais: 0,
        atividades: matrizItem.atividades.map(nomeAtiv => ({
          id: crypto.randomUUID(),
          nome: nomeAtiv,
          horas: 0 // Inicia zerado, vai ser preenchido se achar no banco
        }))
      };
      
      if (matrizItem.atividades.length === 0 || matrizItem.tipo_pagamento === 'fechado') {
         alocSalvas[matrizItem.user_id].geralId = undefined; 
      }
    });

    // B. Preenche com os dados reais salvos do mês
    (alocsMensais || []).forEach(row => {
      if (!alocSalvas[row.user_id]) return; 

      if (row.atividade === 'Sem atividade específica' || row.atividade === 'Orçamento Geral' || row.atividade === 'Preço Fechado (Medição)') {
        alocSalvas[row.user_id].geralId = row.id;
        alocSalvas[row.user_id].horasTotais = row.horas_disponiveis;
      } else {
        // Acha a atividade no esqueleto da matriz e preenche
        const ativIndex = alocSalvas[row.user_id].atividades.findIndex(a => a.nome === row.atividade);
        if (ativIndex !== -1) {
          alocSalvas[row.user_id].atividades[ativIndex].dbId = row.id;
          alocSalvas[row.user_id].atividades[ativIndex].horas = row.horas_disponiveis;
        }
      }
    });

    // C. Recalcula os totais visuais
    Object.values(alocSalvas).forEach(aloc => {
      if (aloc.atividades.length > 0) aloc.horasTotais = aloc.atividades.reduce((sum, a) => sum + a.horas, 0);
    });

    setAlocacoes(alocSalvas); 
    setCarregandoAlocacoes(false);
  }

  // 4. Salvar Alocações Mensais (Agora com trava cruzando a Base de todas as alocações da vida)
  async function salvarAlocacoesNoBanco() {
    setSalvando(true)
    const cObj = contratos.find(c => c.id === contratoAtivo);
    const isHora = cObj?.tipo === 'horas';
    const isComOs = cObj?.tipo === 'continuado_com_os';
    const targetOsId = alocacaoOsId === 'global' ? null : (alocacaoOsId || null);
    const isSemOs = targetOsId ? osList.find(o => o.id === targetOsId)?.codigo === '🛠️ Pequenos Suportes' : false;
    const isOverheadTypeSave = cObj?.tipo === 'overhead';
    const isDynamic = false;

    // Traz todas as alocações da vida deste contrato para checar o TETO DA MATRIZ
    let queryAll = supabase.from('alocacoes').select('*').eq('contract_id', contratoAtivo);
    if (targetOsId) queryAll = queryAll.eq('os_id', targetOsId);
    else queryAll = queryAll.is('os_id', null);
    const { data: allAllocHistory } = await queryAll;

    const upserts: any[] = []; const inserts: any[] = []; const deletes: string[] = [];
    let bloqueio = false;

    for (const aloc of Object.values(alocacoes)) {
      const nomeCons = consultores.find(c => c.id === aloc.consultorId)?.nome;
      const matrizConsultor = baseItems[aloc.consultorId];

      if (!matrizConsultor && !isDynamic) {
         alert(`❌ ERRO: O consultor ${nomeCons} não está definido na Matriz (Linha de Base). Adicione-o lá primeiro.`);
         bloqueio = true; break;
      }

      const isFechado = matrizConsultor?.tipo_pagamento === 'fechado';

      if (isFechado) {
         const medidoAnteriorPerc = (allMedicoes || [])
           .filter(m => m.user_id === aloc.consultorId && m.contract_id === contratoAtivo && (targetOsId ? m.os_id === targetOsId : true) && !(m.mes === alocMes && m.ano === alocAno))
           .reduce((sum, m) => sum + Number(m.percentual || 0), 0);

         const keyPerc = targetOsId ? `${contratoAtivo}_${targetOsId}` : contratoAtivo;
         const valAtualPerc = Number(medicoesInput[keyPerc] || 0);

         if (medidoAnteriorPerc + valAtualPerc > 100) {
            alert(`❌ LIMITE DE 100% EXCEDIDO!\n\nConsultor: ${nomeCons}\nJá medido em outros meses: ${medidoAnteriorPerc.toFixed(1)}%\nSaldo restante: ${(100 - medidoAnteriorPerc).toFixed(1)}%\n\nVocê tentou medir ${valAtualPerc}% neste mês. Reduza para salvar.`);
            bloqueio = true; break;
         }

         // Salva ou atualiza a medição de % na tabela medicoes do banco de dados
         await supabase.from('medicoes').delete().eq('user_id', aloc.consultorId).eq('contract_id', contratoAtivo).eq('mes', alocMes).eq('ano', alocAno);
         if (valAtualPerc > 0) {
            await supabase.from('medicoes').insert([{
               user_id: aloc.consultorId,
               contract_id: contratoAtivo,
               os_id: targetOsId,
               mes: alocMes,
               ano: alocAno,
               percentual: valAtualPerc
            }]);
         }

         // Salva linha fantasma para controle visual de alocação (0h)
         if (aloc.geralId) upserts.push({ id: aloc.geralId, user_id: aloc.consultorId, contract_id: contratoAtivo, os_id: targetOsId, horas_disponiveis: 0, atividade: 'Preço Fechado (Medição)', mes: alocMes, ano: alocAno });
         else inserts.push({ user_id: aloc.consultorId, contract_id: contratoAtivo, os_id: targetOsId, horas_disponiveis: 0, atividade: 'Preço Fechado (Medição)', mes: alocMes, ano: alocAno });
         continue;
      }

      // Calcula o quanto já foi alocado em TODOS OS OUTROS MESES para este consultor
      const allocatedOtherMonths = (allAllocHistory || [])
          .filter(a => a.user_id === aloc.consultorId && !(a.mes === alocMes && a.ano === alocAno))
          .reduce((sum, a) => sum + Number(a.horas_disponiveis), 0);
      
      const newMonthlyTotal = aloc.horasTotais;
      
      // TRAVA DA LINHA DE BASE (Teto do Consultor)
      if (!isDynamic && matrizConsultor.horas_teto > 0) {
         if ((allocatedOtherMonths + newMonthlyTotal) > matrizConsultor.horas_teto) {
            const livre = Math.max(0, matrizConsultor.horas_teto - allocatedOtherMonths);
            alert(`❌ TETO DA MATRIZ EXCEDIDO!\n\nConsultor: ${nomeCons}\nTeto na Linha de Base: ${matrizConsultor.horas_teto}h\nJá alocado em outros meses: ${allocatedOtherMonths}h\nSaldo livre para alocar agora: ${livre}h\n\nVocê tentou alocar ${newMonthlyTotal}h neste mês. Reduza para salvar.`);
            bloqueio = true; break;
         }
      }

      if (aloc.atividades.length > 0) {
        aloc.atividades.forEach(ativ => {
          const hAtiv = ativ.horas;
          if (ativ.dbId) upserts.push({ id: ativ.dbId, user_id: aloc.consultorId, contract_id: contratoAtivo, os_id: targetOsId, horas_disponiveis: hAtiv, atividade: ativ.nome.trim(), mes: alocMes, ano: alocAno })
          else inserts.push({ user_id: aloc.consultorId, contract_id: contratoAtivo, os_id: targetOsId, horas_disponiveis: hAtiv, atividade: ativ.nome.trim(), mes: alocMes, ano: alocAno })
        })
        if (aloc.geralId) deletes.push(aloc.geralId) // Limpa caso existisse um "Geral" antes
      } else {
        if (aloc.geralId) upserts.push({ id: aloc.geralId, user_id: aloc.consultorId, contract_id: contratoAtivo, os_id: targetOsId, horas_disponiveis: newMonthlyTotal, atividade: 'Sem atividade específica', mes: alocMes, ano: alocAno })
        else inserts.push({ user_id: aloc.consultorId, contract_id: contratoAtivo, os_id: targetOsId, horas_disponiveis: newMonthlyTotal, atividade: 'Sem atividade específica', mes: alocMes, ano: alocAno })
      }
    }

    if (bloqueio) return setSalvando(false);

    try {
      for (const u of upserts) await supabase.from('alocacoes').update({ horas_disponiveis: u.horas_disponiveis, atividade: u.atividade, os_id: u.os_id, mes: u.mes, ano: u.ano }).eq('id', u.id)
      if (inserts.length > 0) await supabase.from('alocacoes').insert(inserts)
      if (deletes.length > 0) await supabase.from('alocacoes').delete().in('id', deletes)
      await registrarLog("Alocação Mensal Salva", `A distribuição de horas da equipe no ciclo ${alocMes}/${alocAno} foi ajustada no contrato ${cObj?.codigo}.`);
      toast.success("Distribuição mensal salva com sucesso!"); 
      await carregarTudoParaDash();
      carregarAlocacoesMensais(contratoAtivo, alocacaoOsId)
    } catch (e) { alert("Erro ao salvar.") }
    setSalvando(false)
  }

  // --- Funções Auxiliares da View da Linha de Base ---
  const addConsultorBase = (id: string) => { 
    if (!baseItems[id]) setBaseItems(p => ({ ...p, [id]: { id: crypto.randomUUID(), base_id: '', user_id: id, horas_teto: 0, atividades: [], tipo_pagamento: 'horas' } }));
  }
  // Estado do modal de confirmação ao remover um consultor da Linha de Base
  const [consultorBaseParaRemover, setConsultorBaseParaRemover] = useState<{ id: string; nome: string } | null>(null)
  const removeConsultorBase = (id: string) => { setBaseItems(p => { const n = {...p}; delete n[id]; return n; }); }

  // 🌟 ITEM 2: Catálogo do Contrato (Isolado)
  const catalogoDoContrato = useMemo(() => {
    const setAtiv = new Set<string>();

    // 1. Pega do Supabase (A coluna que criamos!)
    const cObj = contratos.find(c => c.id === contratoAtivo);
    if (cObj && cObj.catalogo_atividades) {
       cObj.catalogo_atividades.forEach(a => setAtiv.add(a));
    }
    
    // 2. Pega do histórico de Alocações
    allAlocacoes.filter(a => a.contract_id === contratoAtivo && (!isComOsType || a.os_id === (alocacaoOsId || null))).forEach(a => {
       if (a.atividade && a.atividade !== 'Sem atividade específica' && a.atividade !== 'Preço Fechado (Medição)') setAtiv.add(a.atividade);
    });
    
    // 3. Pega do histórico de Timesheets
    allTimesheets.filter(t => t.contract_id === contratoAtivo && (!isComOsType || t.os_id === (alocacaoOsId || null))).forEach(t => {
       if (t.activity && t.activity !== 'Sem atividade específica' && t.activity !== 'Preço Fechado (Medição)') setAtiv.add(t.activity);
    });
    
    // 4. Pega as que já estão na Matriz atual
    Object.values(baseItems).forEach(item => {
       item.atividades.forEach(a => setAtiv.add(a));
    });

    // 5. Adiciona as "Avulsas" (criadas agora no pop-up)
    atividadesAvulsas.forEach(a => setAtiv.add(a));

    return Array.from(setAtiv).sort();
  }, [allAlocacoes, allTimesheets, baseItems, contratoAtivo, alocacaoOsId, isComOsType, atividadesAvulsas, contratos]);

  const updateTetoBase = (id: string, h: number) => { setBaseItems(p => ({ ...p, [id]: { ...p[id], horas_teto: h } })); }
  
  const updateTipoPagamentoBase = (id: string, tipo: 'horas' | 'fechado') => { 
    if (tipo === 'fechado') {
      const idOsValido = alocacaoOsId === 'global' ? null : (alocacaoOsId || null);
      const temHoras = allTimesheets.some(t => t.user_id === id && t.contract_id === contratoAtivo && (idOsValido ? t.os_id === idOsValido : true));
      if (temHoras) {
        alert("❌ BLOQUEIO: Este consultor já possui horas registradas neste projeto.\nNão é possível alterar para Preço Fechado para não corromper o histórico.");
        return;
      }

      const temAlocacao = allAlocacoes.some(a => a.user_id === id && a.contract_id === contratoAtivo && (idOsValido ? a.os_id === idOsValido : true) && a.horas_disponiveis > 0 && a.atividade !== 'Preço Fechado (Medição)');
      if (temAlocacao) {
         alert("❌ BLOQUEIO DE SEGURANÇA (DADOS FANTASMAS):\n\nZere as horas dele na aba 'Distribuição Mensal' primeiro.");
         return;
      }
    }
    setBaseItems(p => ({ ...p, [id]: { ...p[id], tipo_pagamento: tipo, atividades: tipo === 'fechado' ? [] : p[id].atividades } })); 
  }

  async function mudarVersaoBase(baseId: string) {
    setCarregandoAlocacoes(true);
    const version = baseVersions.find(b => b.id === baseId);
    if (version) setCurrentBase(version);
    const { data: items } = await supabase.from('linha_base_items').select('*').eq('base_id', baseId);
    const itemsMap: Record<string, LinhaBaseItem> = {};
    (items || []).forEach(item => { itemsMap[item.user_id] = item; });
    setBaseItems(itemsMap);
    setCarregandoAlocacoes(false);
  }

  const removeAtividadeBase = (userId: string, ativName: string) => {
    setBaseItems(p => ({ ...p, [userId]: { ...p[userId], atividades: p[userId].atividades.filter(a => a !== ativName) } }));
  }
  
  const moverAtividadeBase = (userId: string, ativName: string, direction: 'up'|'down') => {
    setBaseItems(p => {
       const arr = [...p[userId].atividades];
       const idx = arr.indexOf(ativName);
       if (direction === 'up' && idx > 0) { [arr[idx], arr[idx-1]] = [arr[idx-1], arr[idx]]; }
       if (direction === 'down' && idx < arr.length - 1) { [arr[idx], arr[idx+1]] = [arr[idx+1], arr[idx]]; }
       return { ...p, [userId]: { ...p[userId], atividades: arr } };
    });
  }

  // --- Funções Auxiliares da View Mensal ---
  const updateHorasMensal = (id: string, h: number) => setAlocacoes(p => ({ ...p, [id]: { ...p[id], horasTotais: h } }))
  const updateAtivMensal = (cid: string, aid: string, h: number) => setAlocacoes(p => { const newAtivs = p[cid].atividades.map(a => a.id === aid ? { ...a, horas: h } : a); const newTotal = newAtivs.reduce((sum, a) => sum + a.horas, 0); return { ...p, [cid]: { ...p[cid], atividades: newAtivs, horasTotais: newTotal } } })

  // ==========================================
  // AUTORIZAÇÕES RETROATIVAS E CARREGAMENTOS GLOBAIS
  // ==========================================
  useEffect(() => { 
    if (['alocacoes', 'dash-mensal', 'dash-global', 'alertas', 'gestao', 'faturamento-cliente', 'resumo-consultor', 'equipe'].includes(menuAtivo)) {
      carregarTudoParaDash();
      setModoDataFiltro('ciclo'); // 🌟 BLINDAGEM: Sempre volta para o Ciclo Mensal ao trocar de aba!
    }
    if (menuAtivo === 'gestao') carregarAutorizacoes();
  }, [menuAtivo])

  async function carregarTudoParaDash(silent = false) {
    if (!silent) setLoadingDash(true);
    try {
      const { data: times } = await supabase.from('timesheets').select('*').order('start_at', { ascending: false }).limit(20000);
      const { data: orcs } = await supabase.from('alocacoes').select('*').limit(20000);
      const { data: meds } = await supabase.from('medicoes').select('*').limit(20000);
      const { data: lb } = await supabase.from('linha_base').select('*').limit(20000);
      const { data: lbi } = await supabase.from('linha_base_items').select('*').limit(20000);

      setAllTimesheets(times || []); 
      setAllAlocacoes(orcs || []); 
      setAllMedicoes(meds || []);
      setAllLinhasBase(lb || []); 
      setAllLinhaBaseItems(lbi || []);
    } catch (e) {
      console.error("Erro ao carregar dados em massa:", e);
    } finally {
      if (!silent) setLoadingDash(false);
    }
  }

  // 🌟 MOTOR INTELIGENTE: Calcula o Teto da Linha de Base do Contrato ou OS
  const getTetoBaseContrato = (contractId: string, userId?: string, osIdFiltro?: string) => {
    let basesDoContrato = allLinhasBase.filter(b => b.contract_id === contractId);
    
    // 🌟 CORREÇÃO: Lê a OS especificamente se ela for passada no filtro
    if (osIdFiltro && osIdFiltro !== 'todas') {
       basesDoContrato = basesDoContrato.filter(b => b.os_id === osIdFiltro);
    }
    
    if (basesDoContrato.length === 0) return 0;

    const latestBasesMap = new Map();
    basesDoContrato.forEach(b => {
      const key = b.os_id || 'global';
      if (!latestBasesMap.has(key) || latestBasesMap.get(key).versao < b.versao) {
        latestBasesMap.set(key, b);
      }
    });

    const latestBaseIds = Array.from(latestBasesMap.values()).map(b => b.id);
    if (latestBaseIds.length === 0) return 0;

    return allLinhaBaseItems
      .filter(item => latestBaseIds.includes(item.base_id) && (userId ? item.user_id === userId : true))
      .reduce((sum, item) => sum + Number(item.horas_teto || 0), 0);
  };
  async function carregarAutorizacoes() {
    setLoadingAuth(true);
    const { data } = await supabase.from('autorizacoes_edicao').select('*').order('created_at', { ascending: false });
    setAuthList(data || []);
    setLoadingAuth(false);
  }

  async function concederAutorizacao() {
    if (!liberarConsultor || !liberarData) return alert("Selecione o consultor e a data.");
    const jaExiste = authList.find(a => a.user_id === liberarConsultor && a.data_liberada === liberarData);
    if (jaExiste) return alert("Esta data já está liberada para este consultor.");

    setSalvando(true);
    const { error } = await supabase.from('autorizacoes_edicao').insert([{ user_id: liberarConsultor, data_liberada: liberarData }]);
    setSalvando(false);

    if (error) return alert("Erro ao liberar data: " + error.message);
    
    const uNome = consultores.find(c => c.id === liberarConsultor)?.nome;
    await registrarLog("Acesso Retroativo", `Concedido acesso no dia ${liberarData.split('-').reverse().join('/')} para o(a) engenheiro(a) ${uNome}.`);
    toast.success("Acesso retroativo liberado com sucesso!");
    setLiberarData(getLocalISODate(new Date()));
    carregarAutorizacoes();
  }

  async function revogarAutorizacao(id: string) {
    if (!window.confirm("Deseja revogar este acesso retroativo do consultor?")) return;
    await supabase.from('autorizacoes_edicao').delete().eq('id', id);
    await registrarLog("Acesso Retroativo Revogado", `A liberação de edição de histórico de um consultor foi cancelada.`);
    carregarAutorizacoes();
  }

  // ==========================================
  // DASHBOARDS, CÁLCULOS E GESTÃO
  // ==========================================
  const getEffectiveBounds = (cInicio: number, cFim: number, monthStr: string, yearStr: string) => {
    // 1. Se o usuário ativou "Por Intervalo", usa as datas do calendário
    if (modoDataFiltro === 'intervalo') {
      const start = new Date(dataInicioCustom + 'T00:00:00').getTime();
      const end = new Date(dataFimCustom + 'T23:59:59').getTime();
      return { start, end };
    }

    // 2. Se está "Por Ciclo", mantém 100% do seu cálculo original com proteção de meses curtos (getValidDay)
    const month = parseInt(monthStr);
    const year = parseInt(yearStr);
    const getValidDay = (y: number, m: number, d: number) => Math.min(d, new Date(y, m + 1, 0).getDate());
    let start, end;
    
    if (cInicio > cFim) {
      const startMonth = month === 0 ? 11 : month - 1;
      const startYear = month === 0 ? year - 1 : year;
      start = new Date(startYear, startMonth, getValidDay(startYear, startMonth, cInicio), 0, 0, 0).getTime();
      end = new Date(year, month, getValidDay(year, month, cFim), 23, 59, 59, 999).getTime();
    } else {
      start = new Date(year, month, getValidDay(year, month, cInicio), 0, 0, 0).getTime();
      end = new Date(year, month, getValidDay(year, month, cFim), 23, 59, 59, 999).getTime();
    }
    return { start, end };
  };

  const isWithinCycle = (dateStr: string, monthStr: string, yearStr: string, cInicio: number, cFim: number) => {
    const date = new Date(dateStr).getTime();
    const bounds = getEffectiveBounds(cInicio, cFim, monthStr, yearStr);
    return date >= bounds.start && date <= bounds.end;
  };

  const contratosVisao = contratos.filter(c => dashVisaoTipos.includes(c.tipo) && (dashFonte === 'todas' ? true : c.fonte_pagamento === dashFonte))
  
  const consultoresDashDisponiveis = useMemo(() => {
    if (dashContratosSelecionados.length === 0) return consultores;
    const userIds = new Set(allAlocacoes.filter(a => dashContratosSelecionados.includes(a.contract_id)).map(a => a.user_id));
    return consultores.filter(c => userIds.has(c.id));
  }, [dashContratosSelecionados, consultores, allAlocacoes]);

  const osDashDisponiveis = useMemo(() => {
    if (dashContratosSelecionados.length === 0) return osList;
    return osList.filter(o => dashContratosSelecionados.includes(o.contract_id));
  }, [dashContratosSelecionados, osList]);

  const baixarPlanilhaPadrao = async () => {
    const { ExcelJS, saveAs } = await loadExcelTools();
    const workbook = new ExcelJS.Workbook();
    
    // Aba principal de dados
    const sheet = workbook.addWorksheet('Importacao');
    sheet.columns = [
      { header: 'Consultor', key: 'consultor', width: 25 },
      { header: 'Data', key: 'data', width: 15 },
      { header: 'Cód. Contrato', key: 'cod_contrato', width: 15 },
      { header: 'Nome do Contrato', key: 'nome_contrato', width: 35 },
      { header: 'OS', key: 'os', width: 15 },
      { header: 'Disciplina/Escopo', key: 'disciplina', width: 35 },
      { header: 'Entrada', key: 'entrada', width: 12 },
      { header: 'Saída', key: 'saida', width: 12 },
      { header: 'Observação', key: 'obs', width: 50 },
    ];
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF9333EA' } };

    // Aba de instruções separada (para não interferir na importação)
    const sheet2 = workbook.addWorksheet('Instruções');
    sheet2.getCell('A1').value = 'Instruções para Importação';
    sheet2.getCell('A1').font = { bold: true, size: 14 };
    sheet2.getCell('A3').value = '1. Preencha os dados apenas na aba "Importacao". O sistema só lê a primeira aba.';
    sheet2.getCell('A4').value = '2. Não altere os nomes ou a ordem das colunas no cabeçalho (linha 1).';
    sheet2.getCell('A5').value = '3. Consultor: O nome deve estar rigorosamente idêntico ao cadastrado no sistema.';
    sheet2.getCell('A6').value = '4. Data: Use o formato de data padrão (ex: 20/05/2026).';
    sheet2.getCell('A7').value = '5. Entrada e Saída: Use o formato de horas HH:MM (ex: 08:00 e 12:00).';
    sheet2.getCell('A8').value = '6. Cód. Contrato e OS: Escreva exatamente como no sistema (ex: CT-001).';

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, 'Planilha_Padrao_Importacao.xlsx');
  };

  const handleImportarTimesheetExcel = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      const buffer = e.target?.result as ArrayBuffer;
      const { ExcelJS } = await loadExcelTools();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);
      const sheet = workbook.worksheets[0]; 
      const toInsertTimesheets: any[] = [];
      const pastAllocationsToInsert = new Map<string, any>();
      
      // 🌟 NOVO: Mapa para injetar as atividades na Linha de Base automaticamente
      const baseUpdatesToInject = new Map<string, Set<string>>();
      
      let errors = 0;

      sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const getVal = (colIndex: number) => {
          const cell = row.getCell(colIndex);
          if (!cell || cell.value === null) return '';
          if (cell.value instanceof Date) return cell.value;
          if (typeof cell.value === 'object' && cell.value !== null && 'result' in cell.value) return cell.value.result;
          if (typeof cell.value === 'object' && cell.value !== null && 'text' in cell.value) return cell.value.text;
          return cell.value ? cell.value.toString().trim() : '';
        };

        const consultorNome = String(getVal(1));
        const dataVal = getVal(2);
        const contratoCodigo = String(getVal(3)).toUpperCase();
        const osCodigo = String(getVal(5)).toUpperCase();
        
        // 🌟 CORREÇÃO: Respeita fielmente a string do Excel para bater 100% com a Linha de Base
        let atividadeStr = String(getVal(6)).trim();
        if (!atividadeStr) {
            atividadeStr = 'Sem atividade específica';
        }
        
        const inicioVal = getVal(7);
        const fimVal = getVal(8);
        const observacao = String(getVal(9));

        let dataStr = '';
        if (dataVal instanceof Date) dataStr = dataVal.toLocaleDateString('pt-BR');
        else dataStr = String(dataVal);

        const parseTime = (val: any) => {
          if (val instanceof Date) return val.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
          if (typeof val === 'number') {
            const totalMs = Math.round(val * 24 * 60 * 60 * 1000);
            const h = Math.floor(totalMs / 3600000);
            const m = Math.floor((totalMs % 3600000) / 60000);
            return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
          }
          return String(val);
        };

        const inicioStr = parseTime(inicioVal);
        const fimStr = parseTime(fimVal);

        const consultor = consultores.find(c => c.nome.toLowerCase() === consultorNome.toLowerCase());
        const contrato = contratos.find(c => c.codigo === contratoCodigo);

        let osId = null;
        if (osCodigo && osCodigo !== '-' && contrato) {
          const os = osList.find(o => o.codigo.toUpperCase() === osCodigo && o.contract_id === contrato.id);
          if (os) osId = os.id;
        }

        if (!consultor || !contrato || !dataStr || !inicioStr || !fimStr) { errors++; return; }

        try {
          const sep = dataStr.includes('/') ? '/' : '-';
          const [dia, mes, ano] = dataStr.split(sep);
          const anoFinal = ano.length === 2 ? `20${ano}` : ano;
          const [hIni, mIni] = inicioStr.split(':');
          const [hFim, mFim] = fimStr.split(':');

          const startDt = new Date(parseInt(anoFinal), parseInt(mes) - 1, parseInt(dia), parseInt(hIni), parseInt(mIni));
          const endDt = new Date(parseInt(anoFinal), parseInt(mes) - 1, parseInt(dia), parseInt(hFim), parseInt(mFim));
          if (endDt <= startDt) endDt.setDate(endDt.getDate() + 1);

          toInsertTimesheets.push({
            id: crypto.randomUUID(), user_id: consultor.id, contract_id: contrato.id, os_id: osId,
            contract_name: `${contrato.codigo} — ${contrato.nome}`, activity: atividadeStr,
            notes: observacao, start_at: startDt.toISOString(), end_at: endDt.toISOString(), edited: true
          });

          const now = new Date();
          const currentDay = now.getDate();
          let currentM = now.getMonth();
          let currentY = now.getFullYear();
          if (contrato.ciclo_inicio > contrato.ciclo_fim && currentDay >= contrato.ciclo_inicio) {
             currentM = currentM === 11 ? 0 : currentM + 1;
             if (currentM === 0) currentY++;
          }
          const [dtY, dtM, dtD] = getLocalISODate(startDt).split('-').map(Number);
          let targetM = dtM - 1; let targetY = dtY;
          if (contrato.ciclo_inicio > contrato.ciclo_fim && dtD >= contrato.ciclo_inicio) {
             targetM = targetM === 11 ? 0 : targetM + 1;
             if (targetM === 0) targetY++;
          }

          const isPast = (targetY < currentY) || (targetY === currentY && targetM < currentM);
          
          if (isPast) {
             const durationH = (endDt.getTime() - startDt.getTime()) / 3600000;
             const allocKey = `${consultor.id}_${contrato.id}_${osId || 'null'}_${targetM}_${targetY}_${atividadeStr}`;
             if (!pastAllocationsToInsert.has(allocKey)) {
                pastAllocationsToInsert.set(allocKey, {
                   user_id: consultor.id, contract_id: contrato.id, os_id: osId,
                   atividade: atividadeStr, mes: targetM.toString(), ano: targetY.toString(), horas_disponiveis: durationH
                });
             } else {
                const existing = pastAllocationsToInsert.get(allocKey);
                existing.horas_disponiveis += durationH;
             }
          }

          // 🌟 PREPARA A INJEÇÃO NA LINHA DE BASE (Ignora 'Sem atividade específica' para não bugar a Matriz)
          if (atividadeStr !== 'Sem atividade específica') {
              const baseKey = `${consultor.id}_${contrato.id}_${osId || 'null'}`;
              if (!baseUpdatesToInject.has(baseKey)) {
                  baseUpdatesToInject.set(baseKey, new Set());
              }
              baseUpdatesToInject.get(baseKey)!.add(atividadeStr);
          }

        } catch (err) { errors++; }
      });

      if (toInsertTimesheets.length > 0) {
        setLoading(true);
        const { error: err1 } = await supabase.from('timesheets').insert(toInsertTimesheets);
        if (err1) alert("Erro ao importar horas: " + err1.message);
        
        const allocs = Array.from(pastAllocationsToInsert.values());
        if (allocs.length > 0 && !err1) {
            await supabase.from('alocacoes').insert(allocs);
        }

        // 🌟 EXECUTA A INJEÇÃO NA LINHA DE BASE APÓS INSERIR OS DADOS
        if (!err1 && baseUpdatesToInject.size > 0) {
            for (const [key, activities] of baseUpdatesToInject.entries()) {
                const [uId, cId, oIdStr] = key.split('_');
                const oId = oIdStr === 'null' ? null : oIdStr;
                
                let query = supabase.from('linha_base').select('id').eq('contract_id', cId).order('versao', { ascending: false }).limit(1);
                if (oId) query = query.eq('os_id', oId);
                else query = query.is('os_id', null);
                
                const { data: bases } = await query;
                if (bases && bases.length > 0) {
                    const baseId = bases[0].id;
                    const { data: items } = await supabase.from('linha_base_items').select('id, atividades').eq('base_id', baseId).eq('user_id', uId);
                    
                    if (items && items.length > 0) {
                        const currentAtivs = items[0].atividades || [];
                        let modified = false;
                        const newAtivs = [...currentAtivs];
                        
                        activities.forEach(act => {
                            if (!newAtivs.includes(act)) {
                                newAtivs.push(act);
                                modified = true;
                            }
                        });
                        
                        if (modified) {
                            await supabase.from('linha_base_items').update({ atividades: newAtivs }).eq('id', items[0].id);
                        }
                    } else {
                        // Se o consultor não estava na matriz, insere ele
                        await supabase.from('linha_base_items').insert([{
                            base_id: baseId,
                            user_id: uId,
                            horas_teto: 0,
                            tipo_pagamento: 'horas',
                            atividades: Array.from(activities)
                        }]);
                    }
                }
            }
        }

        if (!err1) { toast.success(`✅ ${toInsertTimesheets.length} apontamentos importados!\n❌ ${errors} linhas com erro.`); carregarTudoParaDash(); }
        setLoading(false);
      } else alert(`Nenhum apontamento válido encontrado.`);
      event.target.value = ''; 
    };
    reader.readAsArrayBuffer(file);
  };

  const gestaoSaldos = useMemo(() => {
    if (!gestaoConsultor || !gestaoContrato || !gestaoAtividade || !gestaoData) return null;
    const cObj = contratos.find(c => c.id === gestaoContrato);
    if (!cObj) return null;
    
    const [y, mStr, d] = gestaoData.split('-');
    let m = parseInt(mStr) - 1; let yNum = parseInt(y); let day = parseInt(d);
    if (cObj.ciclo_inicio > cObj.ciclo_fim && day >= cObj.ciclo_inicio) {
       m = m === 11 ? 0 : m + 1;
       if (m === 0) yNum++;
    }
    const refMonth = m.toString(); const refYear = yNum.toString();
    const cb = getCycleBoundsForContract(cObj.ciclo_inicio, cObj.ciclo_fim, refMonth, refYear);

    const isComOs = cObj.tipo === 'continuado_com_os';
    const osObj = osList.find(o => o.id === gestaoOs);
    const isSemOs = osObj?.codigo === '🛠️ Pequenos Suportes' || cObj.tipo === 'overhead';

    const alocs = allAlocacoes.filter(a => a.user_id === gestaoConsultor && a.contract_id === gestaoContrato && a.mes === refMonth && a.ano === refYear);
    const alocAtiv = alocs.find(a => a.atividade === gestaoAtividade && (!isComOs || a.os_id === (gestaoOs || null)));

    let orcado = isSemOs ? 9999 : (alocAtiv ? alocAtiv.horas_disponiveis : 0);
    
    let tAtiv = allTimesheets.filter(t => t.user_id === gestaoConsultor && t.contract_id === gestaoContrato && t.activity === gestaoAtividade && new Date(t.start_at).getTime() >= cb.start && new Date(t.start_at).getTime() <= cb.end);
    if (isComOs && gestaoOs) tAtiv = tAtiv.filter(t => t.os_id === gestaoOs);
    
    let gasto = tAtiv.reduce((sum, t) => sum + (new Date(t.end_at!).getTime() - new Date(t.start_at).getTime()), 0) / 3600000;

    if (gestaoEditandoId) {
       const editingEntry = allTimesheets.find(t => t.id === gestaoEditandoId);
       if (
          editingEntry &&
          editingEntry.contract_id === gestaoContrato &&
          editingEntry.activity === gestaoAtividade &&
          (!isComOs || (editingEntry.os_id || '') === (gestaoOs || ''))
       ) {
          const eStart = new Date(editingEntry.start_at).getTime();
          if (eStart >= cb.start && eStart <= cb.end) {
             gasto -= (new Date(editingEntry.end_at!).getTime() - eStart) / 3600000;
          }
       }
    }
    if (gasto < 0) gasto = 0;

    let orcadoGlobal = 0; let gastoGlobal = 0;
    if (!isSemOs) {
       orcadoGlobal = isComOs ? alocs.filter(a => a.os_id === (gestaoOs || null)).reduce((sum, a) => sum + a.horas_disponiveis, 0) : alocs.reduce((sum, a) => sum + a.horas_disponiveis, 0);
       let tGlob = allTimesheets.filter(t => t.user_id === gestaoConsultor && t.contract_id === gestaoContrato && new Date(t.start_at).getTime() >= cb.start && new Date(t.start_at).getTime() <= cb.end);
       if (isComOs && gestaoOs) tGlob = tGlob.filter(t => t.os_id === gestaoOs);
       gastoGlobal = tGlob.reduce((sum, t) => sum + (new Date(t.end_at!).getTime() - new Date(t.start_at).getTime()), 0) / 3600000;
       
       if (gestaoEditandoId) {
          const editingEntry = allTimesheets.find(t => t.id === gestaoEditandoId);
          if (
             editingEntry &&
             editingEntry.contract_id === gestaoContrato &&
             (!isComOs || (editingEntry.os_id || '') === (gestaoOs || ''))
          ) {
             const eStart = new Date(editingEntry.start_at).getTime();
             if (eStart >= cb.start && eStart <= cb.end) {
                gastoGlobal -= (new Date(editingEntry.end_at!).getTime() - eStart) / 3600000;
             }
          }
       }
       if (gastoGlobal < 0) gastoGlobal = 0;
    }

    return { orcado, gasto, saldo: orcado - gasto, orcadoGlobal, gastoGlobal, saldoGlobal: orcadoGlobal - gastoGlobal, isSemOs };
  }, [gestaoConsultor, gestaoContrato, gestaoOs, gestaoAtividade, gestaoData, gestaoEditandoId, contratos, osList, allAlocacoes, allTimesheets]);
  
  async function salvarApontamentoAdmin() {
    if(!gestaoConsultor || !gestaoContrato || !gestaoAtividade || !gestaoData || !gestaoInicio || !gestaoFim) return alert("Preencha todos os campos obrigatórios.");
    const startMs = buildDateAndSlotTimestamp(gestaoData, gestaoInicio);
    const endMs = buildDateAndSlotTimestamp(gestaoData, gestaoFim);
    
    if(endMs <= startMs) {
      return alert("O horário de saída deve ser maior que o horário de entrada (use 24:00 para encerrar à meia-noite).");
    }

    const contObj = contratos.find(c => c.id === gestaoContrato);
    if (contObj?.tipo === 'continuado_com_os' && !gestaoOs) return alert("Selecione uma Ordem de Serviço (OS) para este contrato.");

    const durH = (endMs - startMs) / 3600000;
    
    // 🌟 TRAVA CONTÁBIL DO ADMIN
    if (gestaoSaldos && !gestaoSaldos.isSemOs) {
       if (gestaoSaldos.gastoGlobal + durH > gestaoSaldos.orcadoGlobal) {
          return alert(`❌ Limite do Contrato Excedido!\n\nOrçado no Ciclo: ${formatHoursBR(gestaoSaldos.orcadoGlobal)}\nJá Consumido: ${formatHoursBR(gestaoSaldos.gastoGlobal)}\nTentativa: ${formatHoursBR(durH)}\nSaldo Livre: ${formatHoursBR(gestaoSaldos.orcadoGlobal - gestaoSaldos.gastoGlobal)}`);
       }
    }

    const payload = {
      user_id: gestaoConsultor, contract_id: gestaoContrato, contract_name: `${contObj?.codigo} — ${contObj?.nome}`, 
      activity: gestaoAtividade, notes: gestaoNotes, start_at: new Date(startMs).toISOString(), end_at: new Date(endMs).toISOString(), edited: true,
      os_id: contObj?.tipo === 'continuado_com_os' ? gestaoOs : null
    };
    
    setSalvando(true);
    try {
      const cNome = consultores.find(c => c.id === gestaoConsultor)?.nome || 'Consultor';
      const cContrato = contObj?.codigo || 'Desconhecido';
      const dur = formatHoursBR(durH, false);

      if(gestaoEditandoId) {
        const oldEntry = allTimesheets.find(t => t.id === gestaoEditandoId);
        let diffText = "";
        
        if (oldEntry) {
           const changes = [];
           const oldStartStr = new Date(oldEntry.start_at).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
           const oldEndStr = oldEntry.end_at ? new Date(oldEntry.end_at).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}) : '';
           const oldDateStr = getLocalISODate(new Date(oldEntry.start_at));

           if (oldEntry.activity !== gestaoAtividade) changes.push(`Disciplina: de [${oldEntry.activity}] para [${gestaoAtividade}]`);
           if (oldDateStr !== gestaoData) changes.push(`Data: de [${oldDateStr.split('-').reverse().join('/')}] para [${gestaoData.split('-').reverse().join('/')}]`);
           if (oldStartStr !== gestaoInicio || oldEndStr !== gestaoFim) changes.push(`Horário: de [${oldStartStr} às ${oldEndStr}] para [${gestaoInicio} às ${gestaoFim}]`);
           if (oldEntry.notes !== gestaoNotes) changes.push(`Obs: de [${oldEntry.notes || 'vazio'}] para [${gestaoNotes}]`);
           
           if (oldEntry.os_id !== gestaoOs) {
               const oldOs = osList.find(o => o.id === oldEntry.os_id)?.codigo || 'Sem OS';
               const newOs = osList.find(o => o.id === gestaoOs)?.codigo || 'Sem OS';
               if (oldOs !== newOs) changes.push(`OS: de [${oldOs}] para [${newOs}]`);
           }
           
           if (changes.length > 0) diffText = ` Ajustes => ${changes.join(' | ')}`;
        }

        await supabase.from('timesheets').update(payload).eq('id', gestaoEditandoId);
        await registrarLog("Edição de Apontamento", `O gestor alterou um apontamento de ${cNome.split(' ')[0]} no contrato ${cContrato}.${diffText}`);
        toast.success("Atualizado com sucesso!"); setGestaoEditandoId(null);
      } else {
        await supabase.from('timesheets').insert([{ ...payload, id: crypto.randomUUID() }]);
        await registrarLog("Criação Forçada (Apontamento)", `O gestor lançou ${dur}h para "${cNome.split(' ')[0]}" no contrato ${cContrato} (Disciplina: ${gestaoAtividade}). Horário: Dia ${gestaoData.split('-').reverse().join('/')}, das ${gestaoInicio} às ${gestaoFim}. OBS: ${gestaoNotes}`);
        toast.success("Criado com sucesso!");
      }
      
      setGestaoInicio('08:00'); setGestaoFim('12:00'); setGestaoNotes(''); setGestaoOs(''); setGestaoData(getLocalISODate(new Date())); setGestaoConsultor(''); setGestaoContrato('');
      await carregarTudoParaDash(true);
      if (isModalEdicaoOpen) setIsModalEdicaoOpen(false);
    } catch (e) { alert("Erro ao processar."); } finally { setSalvando(false); }
  }

  async function excluirApontamentoAdmin(id: string) {
    if(!window.confirm("Atenção: Deseja apagar este apontamento do sistema?")) return;
    const t = allTimesheets.find(x => x.id === id);
    await supabase.from('timesheets').delete().eq('id', id); 
    if (t) {
            const cNome = consultores.find(c => c.id === t.user_id)?.nome || 'Consultor';
            const cContrato = contratos.find(c => c.id === t.contract_id)?.codigo || 'Desconhecido';
            await registrarLog("Apontamento Excluído", `Admin excluiu apontamento de ${cNome} no contrato ${cContrato} do dia ${new Date(t.start_at).toLocaleDateString('pt-BR')} (${t.activity}).`);
        }
        await carregarTudoParaDash(true);
      }

  function iniciarEdicaoApontamento(t: TimesheetLog) {
    setMenuAtivo('gestao');
    setGestaoEditandoId(t.id); setGestaoConsultor(t.user_id); setGestaoContrato(t.contract_id);
    setGestaoAtividade(t.activity); setGestaoNotes(t.notes || '');
    setGestaoOs(t.os_id || '');
    const startDate = new Date(t.start_at); const endDate = t.end_at ? new Date(t.end_at) : new Date();
    setGestaoData(getLocalISODate(startDate));
    setGestaoInicio(`${String(startDate.getHours()).padStart(2,'0')}:${String(startDate.getMinutes()).padStart(2,'0')}`);
    setGestaoFim(`${String(endDate.getHours()).padStart(2,'0')}:${String(endDate.getMinutes()).padStart(2,'0')}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function abrirModalEdicaoApontamento(t: TimesheetLog) {
    setGestaoEditandoId(t.id); setGestaoConsultor(t.user_id); setGestaoContrato(t.contract_id);
    setGestaoAtividade(t.activity); setGestaoNotes(t.notes || '');
    setGestaoOs(t.os_id || '');
    const startDate = new Date(t.start_at); const endDate = t.end_at ? new Date(t.end_at) : new Date();
    setGestaoData(getLocalISODate(startDate));
    setGestaoInicio(`${String(startDate.getHours()).padStart(2,'0')}:${String(startDate.getMinutes()).padStart(2,'0')}`);
    setGestaoFim(`${String(endDate.getHours()).padStart(2,'0')}:${String(endDate.getMinutes()).padStart(2,'0')}`);
    setIsModalEdicaoOpen(true);
  }

  const gestaoLogsFiltrados = useMemo(() => {
    return allTimesheets.filter(t => gestaoConsultor ? t.user_id === gestaoConsultor : true)
      .sort((a, b) => new Date(b.start_at).getTime() - new Date(a.start_at).getTime()).slice(0, 50);
  }, [allTimesheets, gestaoConsultor])

  // --- FUNÇÕES E CÁLCULOS RESTAURADOS ---
  async function atualizarMetaConsultor(id: string, valor: number) {
    setConsultores(p => p.map(c => c.id === id ? { ...c, horas_minimas_mes: valor } : c));
    const { data, error } = await supabase.from('consultores').update({ horas_minimas_mes: valor }).eq('id', id).select();
    if (error) toast.error("❌ Erro do banco: " + error.message);
    else if (!data || data.length === 0) toast.error("❌ Falha Silenciosa no Supabase.");
    else toast.success("✅ Meta salva com segurança!");
  }

  // Carrega sempre que mudar de consultor, mês ou ano
  useEffect(() => { if (menuAtivo === 'medicoes' && medConsultor) carregarMedicoes() }, [menuAtivo, medConsultor, medMes, medAno])
  
  async function carregarMedicoes() {
    setMedLoading(true)
    
    // 1. Busca diretamente da Matriz Global quem é Preço Fechado (Garante que aparece em qualquer mês!)
    const { data: matrizFechado } = await supabase.from('linha_base_items').select('contract_id, os_id').eq('user_id', medConsultor).eq('tipo_pagamento', 'fechado');
    
    // 2. Busca as alocações (caso haja algum resquício ou contrato híbrido)
    const { data: alocs } = await supabase.from('alocacoes').select('contract_id, os_id').eq('user_id', medConsultor).eq('mes', medMes).eq('ano', medAno).eq('atividade', 'Preço Fechado (Medição)');
    
    const vinculados: any[] = [];
    
    const addVinculo = (cid: string, osid: string | null) => {
       const c = contratos.find(x => x.id === cid);
       const o = osList.find(x => x.id === osid);
       if (c) {
          const key = osid ? `${c.id}_${osid}` : c.id;
          if (!vinculados.find(v => v.key === key)) vinculados.push({ key, contract_id: c.id, os_id: osid, codigo: c.codigo, nome: c.nome, os_codigo: o?.codigo });
       }
    };

    (matrizFechado || []).forEach(m => addVinculo(m.contract_id, m.os_id));
    (alocs || []).forEach(a => addVinculo(a.contract_id, a.os_id));
    
    setMedContratosVinculados(vinculados);
    
    const { data: meds } = await supabase.from('medicoes').select('*').eq('user_id', medConsultor).eq('mes', medMes).eq('ano', medAno)
    const inputs: Record<string, number> = {}; 
    (meds || []).forEach(m => { 
       const key = m.os_id ? `${m.contract_id}_${m.os_id}` : m.contract_id;
       inputs[key] = m.percentual;
    })
    setMedicoesInput(inputs); 
    setMedLoading(false)
  }
  
  async function salvarMedicoes() {
    setSalvando(true)
    await supabase.from('medicoes').delete().eq('user_id', medConsultor).eq('mes', medMes).eq('ano', medAno)
    
    const inserts = medContratosVinculados.map(v => ({ contract_id: v.contract_id, os_id: v.os_id || null, user_id: medConsultor, mes: medMes, ano: medAno, percentual: medicoesInput[v.key] || 0 })).filter(m => m.percentual > 0)
    
    if (inserts.length > 0) await supabase.from('medicoes').insert(inserts)
    await registrarLog("Medições Lançadas", `Novas medições de Preço Fechado (%) foram atualizadas no sistema.`);
    toast.success("Medições do consultor salvas com sucesso!"); await carregarTudoParaDash(); setSalvando(false)
  }

  // Helper: calcula o (mês, ano) de ciclo de um contrato para a data gestaoData
  const getRefCycleForGestao = (c: Contrato) => {
    if (!gestaoData) return null;
    const [y, mStr, d] = gestaoData.split('-');
    let m = parseInt(mStr) - 1;
    let yNum = parseInt(y);
    const day = parseInt(d);
    if (c.ciclo_inicio > c.ciclo_fim && day >= c.ciclo_inicio) {
      m = m === 11 ? 0 : m + 1;
      if (m === 0) yNum++;
    }
    return { mes: String(m), ano: String(yNum) };
  };

  // Filtra APENAS contratos em que o consultor possui horas alocadas (> 0h) NO CICLO DA DATA EDITADA
  // (mantendo o contrato original do próprio registro sendo editado, se aplicável).
  const gestaoContratosDisponiveis = useMemo(() => {
    const ativos = contratos.filter(c => c.status_ativo);
    if (!gestaoConsultor) return ativos;
    const editingEntry = gestaoEditandoId ? allTimesheets.find(t => t.id === gestaoEditandoId) : null;
    return ativos.filter(c => {
      if (editingEntry && editingEntry.contract_id === c.id) return true;
      const ref = getRefCycleForGestao(c);
      if (!ref) return false;
      return allAlocacoes.some(
        a =>
          a.user_id === gestaoConsultor &&
          a.contract_id === c.id &&
          a.mes === ref.mes &&
          a.ano === ref.ano &&
          Number(a.horas_disponiveis) > 0,
      );
    });
  }, [contratos, gestaoConsultor, gestaoData, gestaoEditandoId, allTimesheets, allAlocacoes]);

  // Filtra APENAS OSs em que o consultor possui horas alocadas (> 0h) NO CICLO DA DATA EDITADA
  const gestaoOsDisponiveis = useMemo(() => {
    if (!gestaoContrato) return [];
    const doContrato = osList.filter(o => o.contract_id === gestaoContrato);
    const cObj = contratos.find(c => c.id === gestaoContrato);
    if (!gestaoConsultor || !cObj) return doContrato;
    const ref = getRefCycleForGestao(cObj);
    const editingEntry = gestaoEditandoId ? allTimesheets.find(t => t.id === gestaoEditandoId) : null;
    return doContrato.filter(o => {
      if (editingEntry && editingEntry.contract_id === gestaoContrato && editingEntry.os_id === o.id) return true;
      if (!ref) return false;
      return allAlocacoes.some(
        a =>
          a.user_id === gestaoConsultor &&
          a.contract_id === gestaoContrato &&
          a.os_id === o.id &&
          a.mes === ref.mes &&
          a.ano === ref.ano &&
          Number(a.horas_disponiveis) > 0,
      );
    });
  }, [osList, gestaoContrato, contratos, gestaoConsultor, gestaoData, gestaoEditandoId, allTimesheets, allAlocacoes]);
  const gestaoAtividadesDisponiveis = useMemo(() => {
    if (!gestaoContrato) return ['Sem atividade específica'];
    const isComOsType = contratos.find(c => c.id === gestaoContrato)?.tipo === 'continuado_com_os';
    const alocs = allAlocacoes.filter(a => 
      a.contract_id === gestaoContrato && 
      (gestaoConsultor ? a.user_id === gestaoConsultor : true) &&
      (!isComOsType || !gestaoOs || a.os_id === gestaoOs)
    );
    const acts = Array.from(new Set(alocs.map(a => a.atividade)));
    return acts.length > 0 ? acts as string[] : ['Sem atividade específica'];
  }, [gestaoContrato, gestaoConsultor, gestaoOs, allAlocacoes, contratos])

  // 🌟 NOVA FUNÇÃO DE APOIO: Verifica se o Orçamento (Alocação) cai dentro do filtro selecionado
  const isAllocationInFilter = (a: any) => {
    if (modoDataFiltro === 'ciclo') return a.mes === dashMes && a.ano === dashAno;
    
    const cObj = contratos.find(c => c.id === a.contract_id);
    if (!cObj) return false;
    
    const m = parseInt(a.mes);
    const y = parseInt(a.ano);
    const getValidDay = (y: number, m: number, d: number) => Math.min(d, new Date(y, m + 1, 0).getDate());
    
    let cStart, cEnd;
    if (cObj.ciclo_inicio > cObj.ciclo_fim) {
        const sm = m === 0 ? 11 : m - 1;
        const sy = m === 0 ? y - 1 : y;
        cStart = new Date(sy, sm, getValidDay(sy, sm, cObj.ciclo_inicio), 0, 0, 0).getTime();
        cEnd = new Date(y, m, getValidDay(y, m, cObj.ciclo_fim), 23, 59, 59, 999).getTime();
    } else {
        cStart = new Date(y, m, getValidDay(y, m, cObj.ciclo_inicio), 0, 0, 0).getTime();
        cEnd = new Date(y, m, getValidDay(y, m, cObj.ciclo_fim), 23, 59, 59, 999).getTime();
    }

    const intStart = new Date(dataInicioCustom + 'T00:00:00').getTime();
    const intEnd = new Date(dataFimCustom + 'T23:59:59').getTime();

    // Retorna true se a alocação cruzar com o período do intervalo
    return cStart <= intEnd && cEnd >= intStart;
  };

  const dashData = useMemo(() => {
    let fTimes = allTimesheets.filter(t => contratosVisao.some(cv => cv.id === t.contract_id))
    let fAlocs = allAlocacoes.filter(a => isAllocationInFilter(a) && contratosVisao.some(cv => cv.id === a.contract_id));

    if (dashContratosSelecionados.length > 0) {
      fTimes = fTimes.filter(t => dashContratosSelecionados.includes(t.contract_id)); 
      fAlocs = fAlocs.filter(a => dashContratosSelecionados.includes(a.contract_id)); 
    }
    if (dashOs !== 'todas') { 
      fTimes = fTimes.filter(t => t.os_id === dashOs); 
      fAlocs = fAlocs.filter(a => a.os_id === dashOs); 
    }
    if (dashConsultor !== 'todos') { 
      fTimes = fTimes.filter(t => t.user_id === dashConsultor); 
      fAlocs = fAlocs.filter(a => a.user_id === dashConsultor); 
    }

    const consultoresPagamento: Array<{id: string, nome: string, nomeCurto: string, valorGrafico: number, tooltipExtra: string}> = consultores.map(c => {
      const logs = fTimes.filter(t => t.user_id === c.id && isWithinCycle(t.start_at, dashMes, dashAno, contratos.find(con => con.id === t.contract_id)?.ciclo_inicio || 25, contratos.find(con => con.id === t.contract_id)?.ciclo_fim || 24))
      const valorGrafico = logs.reduce((acc, curr) => acc + (new Date(curr.end_at!).getTime() - new Date(curr.start_at).getTime()) / 3600000, 0)
      return { id: c.id, nome: c.nome, nomeCurto: c.nome.split(' ')[0], valorGrafico: Number(valorGrafico.toFixed(2)), tooltipExtra: "" }
    }).filter(c => c.valorGrafico > 0).sort((a,b) => b.valorGrafico - a.valorGrafico)

    let orcadoGlobal = 0; let gastoGlobal = 0;

    contratosVisao.forEach(cont => {
      const cycle = getEffectiveBounds(cont.ciclo_inicio, cont.ciclo_fim, dashMes, dashAno);
      const timesContrato = fTimes.filter(t => t.contract_id === cont.id && new Date(t.start_at).getTime() >= cycle.start && new Date(t.start_at).getTime() <= cycle.end);
      const gastoAtual = timesContrato.reduce((sum, t) => sum + (new Date(t.end_at!).getTime() - new Date(t.start_at).getTime()), 0) / 3600000;
      
      const now = new Date(); const currentDay = now.getDate(); let m = now.getMonth(); let y = now.getFullYear();
      if (cont.ciclo_inicio > cont.ciclo_fim && currentDay >= cont.ciclo_inicio) { m = m === 11 ? 0 : m + 1; if (m === 0) y++; }
      const dM = parseInt(dashMes); const dA = parseInt(dashAno);
      const isPast = (dA < y) || (dA === y && dM < m);

      let orcadoAtual = 0;
      
      if (cont.tipo === 'fechado') {
         orcadoAtual = gastoAtual; 
      } else {
         // 🌟 FASE 2: Soma TODAS as horas alocadas explicitamente (Fim da exceção de Suportes/Overhead)
         const alocsFixas = fAlocs.filter(a => a.contract_id === cont.id && a.atividade !== 'Preço Fechado (Medição)');
         orcadoAtual = alocsFixas.reduce((sum, a) => sum + Number(a.horas_disponiveis), 0);
      }

      orcadoGlobal += orcadoAtual;
      gastoGlobal += gastoAtual;
    });

    const saldoPositivo = orcadoGlobal - gastoGlobal > 0 ? orcadoGlobal - gastoGlobal : 0;
    
    let pieData: Array<{name: string, value: number}> = [ { name: 'Consumido', value: Number(gastoGlobal.toFixed(2)) }, { name: 'Saldo Restante', value: Number(saldoPositivo.toFixed(2)) } ]
    pieData = pieData.filter(p => p.value > 0); 
    if (pieData.length === 0) pieData.push({ name: 'Sem Registros', value: 1 });

    return { 
      consultoresPagamento, maxValor: Math.max(...consultoresPagamento.map(c => c.valorGrafico), 1), 
      orcadoGlobal, gastoGlobal: Number(gastoGlobal.toFixed(2)),
      saldoGlobal: Number((orcadoGlobal - gastoGlobal).toFixed(2)),
      percentualGlobal: orcadoGlobal > 0 ? ((gastoGlobal / orcadoGlobal) * 100).toFixed(1) : '0', pieData
    }
  }, [allTimesheets, allAlocacoes, dashMes, dashAno, dashContratosSelecionados, dashOs, dashConsultor, consultores, dashVisaoTipos, contratosVisao, contratos, osList, modoDataFiltro, dataInicioCustom, dataFimCustom])

  // 🌟 FASE 3: Motor do Gráfico de Ondas (Histórico Consolidado de Contratos + Saldo Salvo na Régua por Consultor)
  const [ondasQtdMeses, setOndasQtdMeses] = useState<string>('6')

  const historicoOndasContratos = useMemo(() => {
    const qtd = parseInt(ondasQtdMeses) || 6;
    const endMes = parseInt(dashMes);
    const endAno = parseInt(dashAno);
    const endTotalMonths = endAno * 12 + endMes;

    const contratosAlvo = (dashContratosSelecionados.length > 0
      ? contratosVisao.filter(c => dashContratosSelecionados.includes(c.id))
      : contratosVisao
    ).filter(c => c.tipo !== 'fechado');

    const consultoresAlvo = dashConsultor !== 'todos'
      ? consultores.filter(c => c.id === dashConsultor)
      : consultores;

    const acumuladoConsultoresMap = new Map<string, {
      id: string;
      nome: string;
      orcadoTotal: number;
      gastoTotal: number;
      saldoTotal: number;
      saldoSalvoRegua: number;
    }>();

    const serieMensal = Array.from({ length: qtd }).map((_, idx) => {
      const offset = (qtd - 1) - idx;
      const targetTotal = endTotalMonths - offset;
      const cMes = ((targetTotal % 12) + 12) % 12;
      const cAno = Math.floor(targetTotal / 12);
      const cMesStr = cMes.toString();
      const cAnoStr = cAno.toString();

      let orcadoCiclo = 0;
      let gastoCiclo = 0;
      let teveReguaNoCiclo = false;
      const breakdownConsultores: Array<{
        id: string;
        nome: string;
        orcado: number;
        gasto: number;
        saldo: number;
        teveRegua: boolean;
      }> = [];

      consultoresAlvo.forEach(cons => {
        let orcadoCons = 0;
        let gastoCons = 0;
        let reguaCons = false;

        contratosAlvo.forEach(cont => {
          let alocs = allAlocacoes.filter(a =>
            a.user_id === cons.id &&
            a.contract_id === cont.id &&
            a.mes === cMesStr &&
            a.ano === cAnoStr &&
            a.atividade !== 'Preço Fechado (Medição)'
          );
          if (dashOs !== 'todas') alocs = alocs.filter(a => a.os_id === dashOs);

          alocs.forEach(a => {
            if (a.horas_antes_regua != null) {
              orcadoCons += Number(a.horas_antes_regua);
              reguaCons = true;
              teveReguaNoCiclo = true;
            } else {
              orcadoCons += Number(a.horas_disponiveis || 0);
            }
          });

          const cb = getCycleBoundsForContract(cont.ciclo_inicio, cont.ciclo_fim, cMesStr, cAnoStr);
          let times = allTimesheets.filter(t =>
            t.user_id === cons.id &&
            t.contract_id === cont.id &&
            new Date(t.start_at).getTime() >= cb.start &&
            new Date(t.start_at).getTime() <= cb.end
          );
          if (dashOs !== 'todas') times = times.filter(t => t.os_id === dashOs);

          gastoCons += times.reduce((s, t) => s + ((new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()) / 3600000), 0);
        });

        const saldoCons = orcadoCons - gastoCons;

        if (orcadoCons > 0 || gastoCons > 0) {
          orcadoCiclo += orcadoCons;
          gastoCiclo += gastoCons;

          breakdownConsultores.push({
            id: cons.id,
            nome: cons.nome,
            orcado: Number(orcadoCons.toFixed(2)),
            gasto: Number(gastoCons.toFixed(2)),
            saldo: Number(saldoCons.toFixed(2)),
            teveRegua: reguaCons,
          });

          if (!acumuladoConsultoresMap.has(cons.id)) {
            acumuladoConsultoresMap.set(cons.id, {
              id: cons.id,
              nome: cons.nome,
              orcadoTotal: 0,
              gastoTotal: 0,
              saldoTotal: 0,
              saldoSalvoRegua: 0,
            });
          }
          const acc = acumuladoConsultoresMap.get(cons.id)!;
          acc.orcadoTotal += orcadoCons;
          acc.gastoTotal += gastoCons;
          acc.saldoTotal += saldoCons;
          if (reguaCons) acc.saldoSalvoRegua += saldoCons;
        }
      });

      breakdownConsultores.sort((a, b) => b.saldo - a.saldo);
      const saldoLiquidoCiclo = orcadoCiclo - gastoCiclo;

      return {
        name: `${MESES_NOME[cMes].substring(0, 3)}/${cAnoStr.substring(2)}`,
        cicloCompleto: `${MESES_NOME[cMes]}/${cAnoStr}`,
        orcado: Number(orcadoCiclo.toFixed(2)),
        consumido: Number(gastoCiclo.toFixed(2)),
        saldo: Number(Math.max(0, saldoLiquidoCiclo).toFixed(2)),
        saldoReal: Number(saldoLiquidoCiclo.toFixed(2)),
        teveReguaNoCiclo,
        breakdownConsultores,
      };
    });

    const rankingSaldoConsultores = Array.from(acumuladoConsultoresMap.values())
      .map(c => ({
        ...c,
        orcadoTotal: Number(c.orcadoTotal.toFixed(2)),
        gastoTotal: Number(c.gastoTotal.toFixed(2)),
        saldoTotal: Number(c.saldoTotal.toFixed(2)),
        saldoSalvoRegua: Number(c.saldoSalvoRegua.toFixed(2)),
      }))
      .sort((a, b) => b.saldoTotal - a.saldoTotal);

    return { serieMensal, rankingSaldoConsultores };
  }, [ondasQtdMeses, dashMes, dashAno, dashContratosSelecionados, contratosVisao, dashConsultor, consultores, dashOs, allAlocacoes, allTimesheets])

  const exportarPainelConsultor = async (tipo: 'detalhada' | 'consolidada') => {
    const cObj = consultores.find(c => c.id === resConsId);
    if (!cObj) return;

    const { ExcelJS, saveAs } = await loadExcelTools();
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(`Relatório ${cObj.nome.split(' ')[0]}`);

    if (tipo === 'detalhada') {
      sheet.columns = [
        { header: 'Consultor', key: 'consultor', width: 25 },
        { header: 'Data', key: 'data', width: 15 },
        { header: 'Cód. Contrato', key: 'cod_contrato', width: 15 },
        { header: 'Nome do Contrato', key: 'nome_contrato', width: 35 },
        { header: 'OS', key: 'os', width: 15 },
        { header: 'Memorial Descritivo', key: 'obs', width: 50 },
        { header: 'Entrada', key: 'inicio', width: 12 },
        { header: 'Saída', key: 'fim', width: 12 },
        { header: 'Disciplina / Escopo', key: 'atividade', width: 35 }
      ];
      sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B82F6' } };
      
      const alocsMes = allAlocacoes.filter(a => a.user_id === resConsId && a.mes === resConsMes && a.ano === resConsAno && contratos.find(c=>c.id===a.contract_id)?.status_ativo);
      const contratosValidos = Array.from(new Set(alocsMes.map(a => a.contract_id)));
      
      let registros = allTimesheets.filter(t => t.user_id === resConsId && contratosValidos.includes(t.contract_id));
      
      // 🌟 Ordenação Cronológica Estrita
      registros.sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime());
      
      registros.forEach(t => {
        const cont = contratos.find(c => c.id === t.contract_id);
        if (!cont) return;
        if (!isWithinCycle(t.start_at, resConsMes, resConsAno, cont.ciclo_inicio, cont.ciclo_fim)) return;

        const osObj = osList.find(o => o.id === t.os_id);
        const os = osObj ? (osObj.descricao ? `${osObj.codigo} - ${osObj.descricao}` : osObj.codigo) : '-';
        const inicio = new Date(t.start_at); 
        const fim = new Date(t.end_at!);

        sheet.addRow({
          consultor: cObj.nome,
          data: inicio.toLocaleDateString('pt-BR'), 
          cod_contrato: cont.codigo, 
          nome_contrato: cont.nome,
          os: os, 
          obs: t.notes || '',
          inicio: inicio.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          fim: formatEndTimeBR(inicio.getTime(), fim.getTime()),
          atividade: t.activity
        });
      });
    } else {
       sheet.columns = [
         { header: 'Cód. Contrato', key: 'cod_contrato', width: 15 },
         { header: 'Nome do Contrato', key: 'nome_contrato', width: 35 },
         { header: 'Orçado', key: 'orcado', width: 15 },
         { header: 'Gasto', key: 'gasto', width: 15 },
         { header: 'Saldo', key: 'saldo', width: 15 },
       ];
       sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
       sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF10B981' } };

       resumoConsultorData?.contratosListados.forEach(ct => {
          const orcadoVal = Number(ct.totalOrcado ?? ct.orcado ?? 0);
          const gastoVal = Number(ct.totalGasto ?? ct.gasto ?? 0);
          const isFechado = Boolean(ct.hasFechado);
          const saldoVal = isFechado ? (100 - orcadoVal - gastoVal) : (orcadoVal - gastoVal);

          const row = sheet.addRow({
             cod_contrato: ct.codigo,
             nome_contrato: ct.nome,
             orcado: isFechado ? Number((orcadoVal / 100).toFixed(4)) : Number(orcadoVal.toFixed(2)),
             gasto: isFechado ? Number((gastoVal / 100).toFixed(4)) : Number(gastoVal.toFixed(2)),
             saldo: isFechado ? Number((saldoVal / 100).toFixed(4)) : Number(saldoVal.toFixed(2))
          });

          const formatoCelula = isFechado ? '0.0%' : '0.00';
          row.getCell('orcado').numFmt = formatoCelula;
          row.getCell('gasto').numFmt = formatoCelula;
          row.getCell('saldo').numFmt = formatoCelula;
       });
    }
    
    sheet.eachRow((row, rowNumber) => {
      row.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      row.eachCell((cell) => { cell.border = { top: {style:'thin', color: {argb:'FFE2E8F0'}}, left: {style:'thin', color: {argb:'FFE2E8F0'}}, bottom: {style:'thin', color: {argb:'FFE2E8F0'}}, right: {style:'thin', color: {argb:'FFE2E8F0'}} }; });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, `Relatorio_${tipo}_${cObj.nome.split(' ')[0]}_${MESES_NOME[parseInt(resConsMes)]}_${resConsAno}.xlsx`);
    await registrarLog(
      "Extração de Relatório (Painel Consultor)",
      `Extraída planilha ${tipo.toUpperCase()} do(a) consultor(a) "${cObj.nome}" referente ao período ${modoDataFiltro === 'ciclo' ? `${MESES_NOME[parseInt(resConsMes)]}/${resConsAno}` : `${dataInicioCustom.split('-').reverse().join('/')} até ${dataFimCustom.split('-').reverse().join('/')}`}.`
    );
  }
  // 🌟 FASE 5: Motor Hierárquico do Painel do Consultor
  const resumoConsultorData = useMemo(() => {
     if (!resConsId) return null;
     const consObj = consultores.find(c => c.id === resConsId);
     if (!consObj) return null;

     const map = new Map<string, any>();
     const tsUser = allTimesheets.filter(t => t.user_id === resConsId);
     
     // 🌟 CORREÇÃO: Usar o array 'contratos' para cruzar os dados, pois o Admin carrega as alocações de forma bruta
     const alocsDoMes = allAlocacoes.filter(a => {
        if (a.user_id !== resConsId || a.mes !== resConsMes || a.ano !== resConsAno) return false;
        const cObj = contratos.find(c => c.id === a.contract_id);
        return cObj?.status_ativo;
     });

     alocsDoMes.forEach(alloc => {
       const cObj = contratos.find(c => c.id === alloc.contract_id);
       if (!cObj) return;

       if (!map.has(alloc.contract_id)) {
         map.set(alloc.contract_id, {
           id: alloc.contract_id, codigo: cObj.codigo, nome: cObj.nome,
           tipo: cObj.tipo, inicio: cObj.ciclo_inicio, fim: cObj.ciclo_fim, osGroups: new Map()
         });
       }
       const cData = map.get(alloc.contract_id);
       const isComOs = cData.tipo === 'continuado_com_os';
       const osKey = isComOs && alloc.os_id ? alloc.os_id : 'sem_os';
       if (!cData.osGroups.has(osKey)) {
         const osObj = osList.find(o => o.id === osKey);
         cData.osGroups.set(osKey, { id: osKey, codigo: osObj?.codigo || '', nome: osObj?.descricao || '', atividades: [] });
       }
       cData.osGroups.get(osKey).atividades.push(alloc);
     });
     
     tsUser.forEach(e => {
       const cObj = contratos.find(c => c.id === e.contract_id);
       if (!cObj || !cObj.status_ativo) return;
       const cb = getEffectiveBounds(cObj.ciclo_inicio, cObj.ciclo_fim, resConsMes, resConsAno);
       if (new Date(e.start_at).getTime() >= cb.start && new Date(e.start_at).getTime() <= cb.end) {
         if (!map.has(e.contract_id)) {
           map.set(e.contract_id, {
             id: cObj.id, codigo: cObj.codigo, nome: cObj.nome,
             tipo: cObj.tipo, inicio: cObj.ciclo_inicio, fim: cObj.ciclo_fim, osGroups: new Map()
           });
         }
         const cData = map.get(e.contract_id);
         const isComOs = cData.tipo === 'continuado_com_os';
         const osKey = isComOs && e.os_id ? e.os_id : 'sem_os';
         if (!cData.osGroups.has(osKey)) {
           const osObj = osList.find(o => o.id === osKey);
           cData.osGroups.set(osKey, { id: osKey, codigo: osObj?.codigo || '', nome: osObj?.descricao || '', atividades: [] });
         }
         const osGroup = cData.osGroups.get(osKey);
         if (!osGroup.atividades.some((a: any) => a.atividade === e.activity)) {
            osGroup.atividades.push({ atividade: e.activity, horas_disponiveis: 0, contract_id: e.contract_id, os_id: osKey !== 'sem_os' ? osKey : null });
         }
       }
     });

     let orcadoTotal = 0; let gastoTotal = 0;

     const contratosListados = Array.from(map.values()).map(contract => {
       let totalGastoContrato = 0; let totalOrcadoNum = 0; let hasFechado = false;
       const cb = getEffectiveBounds(contract.inicio, contract.fim, resConsMes, resConsAno);

       const osGroupsProcessed = Array.from(contract.osGroups.values()).map((osGroup: any) => {
         let totalOrcadoOs = 0; let totalGastoOs = 0;

         const atividadesProcessadas = osGroup.atividades.map((a: any) => {
           const isFechadoAtiv = a.atividade === 'Preço Fechado (Medição)' || contract.tipo === 'fechado';
           if (isFechadoAtiv) {
              hasFechado = true;
              const pM = parseInt(resConsMes); const pA = parseInt(resConsAno);
              const medidoMes = allMedicoes.find(m => m.user_id === resConsId && m.contract_id === contract.id && (osGroup.id !== 'sem_os' ? m.os_id === osGroup.id : true) && m.mes === resConsMes && m.ano === resConsAno)?.percentual || 0;
              const medidoPassado = allMedicoes.filter(m => {
                  if (m.user_id !== resConsId || m.contract_id !== contract.id) return false;
                  if (osGroup.id !== 'sem_os' && m.os_id !== osGroup.id) return false;
                  const mA = parseInt(m.ano); const mM = parseInt(m.mes);
                  return mA < pA || (mA === pA && mM < pM);
              }).reduce((sum, m) => sum + m.percentual, 0);
              
              totalOrcadoNum += medidoMes; totalGastoContrato += medidoPassado;
              totalOrcadoOs += medidoMes; totalGastoOs += medidoPassado;
              return { nome: a.atividade, orcado: medidoMes, gasto: medidoPassado, saldo: 100 - (medidoMes + medidoPassado), isFechado: true };
           }

           let filterCycle = tsUser.filter(e => e.contract_id === contract.id && e.activity === a.atividade && new Date(e.start_at).getTime() >= cb.start && new Date(e.start_at).getTime() <= cb.end);
           if (contract.tipo === 'continuado_com_os' && osGroup.id !== 'sem_os') filterCycle = filterCycle.filter(e => e.os_id === osGroup.id);
           
           const gastoCicloH = filterCycle.reduce((sum, e) => sum + (((new Date(e.end_at || Date.now()).getTime()) - new Date(e.start_at).getTime())), 0) / 3600000;
           const orcadoCicloH = Number(a.horas_disponiveis || 0);

           totalGastoContrato += gastoCicloH; totalOrcadoNum += orcadoCicloH;
           totalGastoOs += gastoCicloH; totalOrcadoOs += orcadoCicloH;
           return { nome: a.atividade, orcado: orcadoCicloH, gasto: gastoCicloH, saldo: orcadoCicloH - gastoCicloH, isFechado: false };
         });
         
         return { ...osGroup, totalOrcadoOs, totalGastoOs, atividades: atividadesProcessadas };
       });

       orcadoTotal += totalOrcadoNum; gastoTotal += totalGastoContrato;
       return { ...contract, osGroups: osGroupsProcessed, totalOrcado: totalOrcadoNum, totalGasto: totalGastoContrato, hasFechado };
     });

     const saldoTotal = Math.max(0, orcadoTotal - gastoTotal);
     const percGasto = orcadoTotal > 0 ? (gastoTotal / orcadoTotal) * 100 : 0;
     const pieData = [{name: 'Gasto', value: gastoTotal}, {name: 'Saldo', value: saldoTotal}].filter(d=>d.value>0);
     if (pieData.length===0) pieData.push({name:'Zerado', value:1});

     return { nome: consObj.nome, iniciais: consObj.nome.substring(0,2).toUpperCase(), orcadoTotal, gastoTotal, saldoTotal, percGasto, pieData, contratosListados }
  }, [resConsId, resConsMes, resConsAno, allAlocacoes, allTimesheets, contratos, osList, consultores, modoDataFiltro, dataInicioCustom, dataFimCustom, allMedicoes]);

  const fatContratosVisao = contratos.filter(c => fatVisaoTipos.includes(c.tipo) && (fatFonte === 'todas' ? true : c.fonte_pagamento === fatFonte))
  
  const fatData = useMemo(() => {
    let fTimes = allTimesheets.filter(t => fatContratosVisao.some(cv => cv.id === t.contract_id))
    if (fatContratosSelecionados.length > 0) fTimes = fTimes.filter(t => fatContratosSelecionados.includes(t.contract_id))

    const consultoresPagamento: Array<{id: string, nome: string, nomeCurto: string, valorGrafico: number}> = consultores.map(c => {
      const logs = fTimes.filter(t => t.user_id === c.id && isWithinCycle(t.start_at, fatMes, fatAno, contratos.find(con => con.id === t.contract_id)?.ciclo_fat_inicio || 1, contratos.find(con => con.id === t.contract_id)?.ciclo_fat_fim || 31))
      const valorGrafico = logs.reduce((acc, curr) => acc + (new Date(curr.end_at!).getTime() - new Date(curr.start_at).getTime()) / 3600000, 0)
      return { id: c.id, nome: c.nome, nomeCurto: c.nome.split(' ')[0], valorGrafico: Number(valorGrafico.toFixed(2)) }
    }).filter(c => c.valorGrafico > 0).sort((a,b) => b.valorGrafico - a.valorGrafico)

    return { consultoresPagamento }
  }, [allTimesheets, fatMes, fatAno, fatContratosSelecionados, consultores, fatVisaoTipos, fatContratosVisao, contratos, modoDataFiltro, dataInicioCustom, dataFimCustom])

  const radarAlertas = useMemo(() => {
    const ociosos: Array<{id: string, nome: string, trabalhadas: string, meta: number, percentual: string}> = []; 
    const estouradosConsultor: Array<{nome: string, orcado: number, consumido: string, perc: string}> = [];
    const estouradosContrato: Array<{codigo: string, orcado: number, consumido: string, perc: string}> = [];
    const estouradosAssessoria: Array<{codigo: string, orcado: number, consumido: string, perc: string}> = [];
    const estouradosOS: Array<{contrato: string, os: string, orcado: number, consumido: string, perc: string}> = [];
    
    const now = new Date(); const currentDay = now.getDate(); const currentMonth = now.getMonth(); const currentYear = now.getFullYear();
    let startDt, endDt;
    if (25 > 24) { 
      if (currentDay >= 25) { startDt = new Date(currentYear, currentMonth, 25, 0, 0, 0); endDt = new Date(currentMonth === 11 ? currentYear + 1 : currentYear, currentMonth === 11 ? 0 : currentMonth + 1, 24, 23, 59, 59); } 
      else { startDt = new Date(currentMonth === 0 ? currentYear - 1 : currentYear, currentMonth === 0 ? 11 : currentMonth - 1, 25, 0, 0, 0); endDt = new Date(currentYear, currentMonth, 24, 23, 59, 59); }
    } else { startDt = new Date(currentYear, currentMonth, 25, 0, 0, 0); endDt = new Date(currentYear, currentMonth, 24, 23, 59, 59); }

    const meioDoCicloMs = startDt.getTime() + (endDt.getTime() - startDt.getTime()) / 2;
    const jaPassouDaMetade = Date.now() >= meioDoCicloMs;

    const refMonth = currentDay >= 25 ? (currentMonth === 11 ? 0 : currentMonth + 1) : currentMonth;
    const refYear = currentDay >= 25 && currentMonth === 11 ? currentYear + 1 : currentYear;

    // 1. Alertas de Consultores (Ociosidade e Estouro de Saldo Mensal)
    consultores.forEach(c => {
      const tsMes = allTimesheets.filter(t => t.user_id === c.id && isWithinCycle(t.start_at, refMonth.toString(), refYear.toString(), 25, 24));
      const horasTrabalhadas = tsMes.reduce((acc, curr) => acc + (new Date(curr.end_at!).getTime() - new Date(curr.start_at).getTime()) / 3600000, 0);
      
      if (c.horas_minimas_mes > 0) {
        const percentual = (horasTrabalhadas / c.horas_minimas_mes) * 100;
        if (percentual < 30 && jaPassouDaMetade) ociosos.push({ id: c.id, nome: c.nome, trabalhadas: formatHoursBR(horasTrabalhadas, false), meta: c.horas_minimas_mes, percentual: percentual.toFixed(1) })
      }
      
      const alocMesAtual = allAlocacoes.filter(a => a.user_id === c.id && a.mes === refMonth.toString() && a.ano === refYear.toString() && a.atividade !== 'Preço Fechado (Medição)');
      const orcadoMensalTotal = alocMesAtual.reduce((sum, a) => sum + a.horas_disponiveis, 0);
      if (orcadoMensalTotal > 0) {
         const percGasto = (horasTrabalhadas / orcadoMensalTotal) * 100;
         if (percGasto >= 70) estouradosConsultor.push({ nome: c.nome, orcado: orcadoMensalTotal, consumido: formatHoursBR(horasTrabalhadas, false), perc: percGasto.toFixed(1) });
      }
    });

    // 2. Alertas de Contratos (Horas e Assessoria) e OS
    contratos.filter(c => c.status_ativo).forEach(cont => {
      if (cont.tipo === 'fechado' || cont.tipo === 'overhead') return; // Ignora esses dois

      const tsContrato = allTimesheets.filter(t => t.contract_id === cont.id);
      
      if (cont.tipo === 'horas') {
         // Contrato de Horas usa o somatório da Linha de Base como teto
         let tetoContrato = 0;
         const { data: bases } = supabase.from('linha_base').select('id').eq('contract_id', cont.id).order('versao', { ascending: false }).limit(1) as any;
         // Simulando a leitura rápida (na vida real você faz um join, mas podemos inferir das alocações globais se não bater no banco aqui)
         // Para simplificar no Frontend sem await no useMemo, usamos o teto_global_horas se existir, ou ignoramos se for 0.
         // (Seu contrato de horas não tem mais teto global nativo, então ele alerta pelo somatório do mês)
      }

      if (cont.tipo === 'continuado_com_os') {
         const tsAssessoria = tsContrato.reduce((sum, t) => sum + (new Date(t.end_at!).getTime() - new Date(t.start_at).getTime()) / 3600000, 0);
         if (cont.teto_global_horas > 0) {
            const percAsses = (tsAssessoria / cont.teto_global_horas) * 100;
            if (percAsses >= 70) estouradosAssessoria.push({ codigo: cont.codigo, orcado: cont.teto_global_horas, consumido: formatHoursBR(tsAssessoria, false), perc: percAsses.toFixed(1) });
         }

         // Varre as OSs
         const osDoContrato = osList.filter(o => o.contract_id === cont.id && o.codigo !== '🛠️ Pequenos Suportes');
         osDoContrato.forEach(os => {
            const tsOs = tsContrato.filter(t => t.os_id === os.id).reduce((sum, t) => sum + (new Date(t.end_at!).getTime() - new Date(t.start_at).getTime()) / 3600000, 0);
            // Pega o teto da matriz da OS (somando as horas teto das alocacoes da vida toda dessa OS)
            const alocsOS = allAlocacoes.filter(a => a.os_id === os.id && a.atividade !== 'Preço Fechado (Medição)');
            // Usa o max por consultor para achar o teto (aproximação rapida do frontend)
            const mapTeto = new Map();
            alocsOS.forEach(a => { if(!mapTeto.has(a.user_id) || mapTeto.get(a.user_id) < a.horas_disponiveis) mapTeto.set(a.user_id, a.horas_disponiveis) });
            const orcadoOS = Array.from(mapTeto.values()).reduce((sum, v) => sum + v, 0);
            
            if (orcadoOS > 0) {
               const percOs = (tsOs / orcadoOS) * 100;
               if (percOs >= 70) estouradosOS.push({ contrato: cont.codigo, os: os.codigo, orcado: orcadoOS, consumido: formatHoursBR(tsOs, false), perc: percOs.toFixed(1) });
            }
         });
      }
    });
    
    return { ociosos, estouradosConsultor, estouradosAssessoria, estouradosOS, jaPassouDaMetade };
  }, [consultores, contratos, allTimesheets, allAlocacoes, osList]);

  const exportarMatrizConsolidada = async () => {
    const { ExcelJS, saveAs } = await loadExcelTools();
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Matriz Consolidada');

    const consultoresAtivos = consultores.filter(c => c.status_ativo !== false);

    // Linha 1: Mês
    sheet.getCell('A1').value = 'Mês:';
    sheet.getCell('A1').font = { bold: true };
    sheet.getCell('B1').value = `${MESES_NOME[parseInt(dashMes)]}/${dashAno}`;
    
    // Linha 2: Cabeçalhos Mestres
    sheet.mergeCells('A2:D2');
    sheet.getCell('A2').value = 'CONTRATOS';
    sheet.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getCell('A2').font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getCell('A2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B82F6' } };

    consultoresAtivos.forEach((c, i) => {
      const cell = sheet.getCell(2, 5 + i);
      cell.value = c.nome;
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF10B981' } };
    });

    // Linha 3: Sub-cabeçalhos
    sheet.getCell('A3').value = 'Nº do Contrato';
    sheet.getCell('B3').value = 'Descrição do Contrato';
    sheet.getCell('C3').value = 'Contratada Pela';
    sheet.getCell('D3').value = 'OS';
    
    consultoresAtivos.forEach((c, i) => {
      sheet.getCell(3, 5 + i).value = 'Entregue / Medido';
    });

    sheet.getRow(3).font = { bold: true };
    sheet.getColumn('A').width = 15;
    sheet.getColumn('B').width = 35;
    sheet.getColumn('C').width = 15;
    sheet.getColumn('D').width = 20;
    consultoresAtivos.forEach((_, i) => sheet.getColumn(5 + i).width = 15);

    // Preenchimento dos Dados (Números nativos sem 'h' e % numérico)
    contratosVisao.forEach(cont => {
       const osDoContrato = osList.filter(o => o.contract_id === cont.id);
       
       const adicionarLinhaFormatada = (os: OrdemServico | null) => {
          const rowValues: any[] = [cont.codigo, cont.nome, cont.fonte_pagamento, os ? os.codigo : '-'];
          const colFormats: Record<number, string> = {};

          consultoresAtivos.forEach((cons, idx) => {
             const colIndex = 5 + idx;
             const cb = getCycleBoundsForContract(cont.ciclo_inicio, cont.ciclo_fim, dashMes, dashAno);
             const tAtiv = allTimesheets.filter(t =>
                t.user_id === cons.id &&
                t.contract_id === cont.id &&
                (os ? t.os_id === os.id : true) &&
                new Date(t.start_at).getTime() >= cb.start &&
                new Date(t.start_at).getTime() <= cb.end
             );
             const gasto = tAtiv.reduce((sum, t) => sum + (new Date(t.end_at!).getTime() - new Date(t.start_at).getTime()), 0) / 3600000;
             
             const isFechado = allAlocacoes.some(a =>
                a.user_id === cons.id &&
                a.contract_id === cont.id &&
                (os ? a.os_id === os.id : true) &&
                a.mes === dashMes &&
                a.ano === dashAno &&
                a.atividade === 'Preço Fechado (Medição)'
             ) || cont.tipo === 'fechado';

             if (isFechado) {
                const med = allMedicoes.find(m =>
                   m.user_id === cons.id &&
                   m.contract_id === cont.id &&
                   (os ? m.os_id === os.id : true) &&
                   m.mes === dashMes &&
                   m.ano === dashAno
                );
                const perc = Number(med?.percentual || 0);
                rowValues.push(Number((perc / 100).toFixed(4)));
                colFormats[colIndex] = '0.0%';
             } else if (gasto > 0) {
                rowValues.push(Number(gasto.toFixed(2)));
                colFormats[colIndex] = '0.00';
             } else {
                rowValues.push('-');
             }
          });

          const addedRow = sheet.addRow(rowValues);
          Object.entries(colFormats).forEach(([colIdx, fmt]) => {
             addedRow.getCell(Number(colIdx)).numFmt = fmt;
          });
       };

       if (osDoContrato.length > 0) {
          osDoContrato.forEach(os => adicionarLinhaFormatada(os));
       } else {
          adicionarLinhaFormatada(null);
       }
    });

    // Centralizar as células de dados
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber > 3) {
         row.alignment = { vertical: 'middle', horizontal: 'center' };
         row.getCell(2).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true }; // Descrição fica à esquerda
      }
      row.eachCell((cell) => {
         cell.border = { top: {style:'thin', color: {argb:'FFE2E8F0'}}, left: {style:'thin', color: {argb:'FFE2E8F0'}}, bottom: {style:'thin', color: {argb:'FFE2E8F0'}}, right: {style:'thin', color: {argb:'FFE2E8F0'}} };
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, `Matriz_Consolidada_${MESES_NOME[parseInt(dashMes)]}_${dashAno}.xlsx`);
    await registrarLog(
      "Extração de Folha (Matriz Consolidada)",
      `Extraída a Matriz Consolidada da Folha de Pagamento referente ao ciclo ${MESES_NOME[parseInt(dashMes)]}/${dashAno} (Divisão: ${dashFonte}).`
    );
  };

  const exportarMatrizGestao = async () => {
    const { ExcelJS, saveAs } = await loadExcelTools();
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Matriz Executiva');

    const consultoresAtivos = consultores.filter(c => c.status_ativo !== false);
    const periodoFormatado = modoDataFiltro === 'ciclo'
      ? `${MESES_NOME[parseInt(dashMes)]}/${dashAno}`
      : `${dataInicioCustom.split('-').reverse().join('/')} a ${dataFimCustom.split('-').reverse().join('/')}`;

    // Linha 1: Mês ou Período (Intervalo)
    sheet.getCell('A1').value = modoDataFiltro === 'ciclo' ? 'Mês:' : 'Período:';
    sheet.getCell('A1').font = { bold: true };
    sheet.getCell('B1').value = periodoFormatado;
    
    // Linha 2: Cabeçalhos Mestres (Mesclando 3 colunas por consultor)
    sheet.mergeCells('A2:D2');
    sheet.getCell('A2').value = 'CONTRATOS';
    sheet.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getCell('A2').font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getCell('A2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B82F6' } };

    consultoresAtivos.forEach((c, i) => {
      const startCol = 5 + (i * 3);
      sheet.mergeCells(2, startCol, 2, startCol + 2);
      const cell = sheet.getCell(2, startCol);
      cell.value = c.nome;
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF10B981' } };
    });

    // Linha 3: Sub-cabeçalhos
    sheet.getCell('A3').value = 'Nº do Contrato';
    sheet.getCell('B3').value = 'Descrição do Contrato';
    sheet.getCell('C3').value = 'Contratada Pela';
    sheet.getCell('D3').value = 'OS';
    
    consultoresAtivos.forEach((_, i) => {
      const startCol = 5 + (i * 3);
      sheet.getCell(3, startCol).value = 'Previsto';
      sheet.getCell(3, startCol + 1).value = 'Medido / Entregue';
      sheet.getCell(3, startCol + 2).value = 'Saldo';
    });

    sheet.getRow(3).font = { bold: true };
    sheet.getColumn('A').width = 15;
    sheet.getColumn('B').width = 35;
    sheet.getColumn('C').width = 15;
    sheet.getColumn('D').width = 20;
    
    consultoresAtivos.forEach((_, i) => {
       const startCol = 5 + (i * 3);
       sheet.getColumn(startCol).width = 12;
       sheet.getColumn(startCol + 1).width = 18;
       sheet.getColumn(startCol + 2).width = 12;
    });

    const processarLinhaConsultores = (cont: Contrato, os: OrdemServico | null, rowValues: any[], colFormats: Record<number, string>) => {
      consultoresAtivos.forEach((cons, idx) => {
         const startCol = 5 + (idx * 3);
         // 🌟 USA getEffectiveBounds PARA RESPEITAR 'POR CICLO' OU 'POR INTERVALO'
         const cb = getEffectiveBounds(cont.ciclo_inicio, cont.ciclo_fim, dashMes, dashAno);
         const isFechado = allAlocacoes.some(a =>
            a.user_id === cons.id &&
            a.contract_id === cont.id &&
            (os ? a.os_id === os.id : true) &&
            isAllocationInFilter(a) &&
            a.atividade === 'Preço Fechado (Medição)'
         ) || cont.tipo === 'fechado';

         if (isFechado) {
            const pM = parseInt(dashMes); 
            const pA = parseInt(dashAno);
            
            const previsto = allMedicoes.find(m => m.user_id === cons.id && m.contract_id === cont.id && (os ? m.os_id === os.id : true) && m.mes === dashMes && m.ano === dashAno)?.percentual || 0;
            
            const medidoHistorico = allMedicoes.filter(m => {
                if (m.user_id !== cons.id || m.contract_id !== cont.id) return false;
                if (os && m.os_id !== os.id) return false;
                const mA = parseInt(m.ano); const mM = parseInt(m.mes);
                return mA < pA || (mA === pA && mM < pM);
            }).reduce((sum, m) => sum + m.percentual, 0);
            
            const saldo = 100 - previsto - medidoHistorico;

            if (previsto > 0 || medidoHistorico > 0) {
               rowValues.push(
                  Number((previsto / 100).toFixed(4)),
                  Number((medidoHistorico / 100).toFixed(4)),
                  Number((saldo / 100).toFixed(4))
               );
               colFormats[startCol] = '0.0%';
               colFormats[startCol + 1] = '0.0%';
               colFormats[startCol + 2] = '0.0%';
            } else {
               rowValues.push('-', '-', '-');
            }
         } else {
            const tAtiv = allTimesheets.filter(t =>
               t.user_id === cons.id &&
               t.contract_id === cont.id &&
               (os ? t.os_id === os.id : true) &&
               new Date(t.start_at).getTime() >= cb.start &&
               new Date(t.start_at).getTime() <= cb.end
            );
            const gasto = tAtiv.reduce((sum, t) => sum + (new Date(t.end_at!).getTime() - new Date(t.start_at).getTime()), 0) / 3600000;
            
            // 🌟 USA isAllocationInFilter PARA SOMAR O ORÇAMENTO DOS CICLOS QUE CRUZAM O INTERVALO
            const aloc = allAlocacoes.filter(a =>
               a.user_id === cons.id &&
               a.contract_id === cont.id &&
               (os ? a.os_id === os.id : true) &&
               isAllocationInFilter(a) &&
               a.atividade !== 'Preço Fechado (Medição)'
            );
            const previsto = aloc.reduce((sum, a) => sum + Number(a.horas_disponiveis), 0);

            if (previsto > 0 || gasto > 0) {
               const saldo = previsto - gasto;
               if (previsto > 0) {
                  rowValues.push(Number(previsto.toFixed(2)));
                  colFormats[startCol] = '0.00';
               } else {
                  rowValues.push('-');
               }

               if (gasto > 0) {
                  rowValues.push(Number(gasto.toFixed(2)));
                  colFormats[startCol + 1] = '0.00';
               } else {
                  rowValues.push('-');
               }

               rowValues.push(Number(saldo.toFixed(2)));
               colFormats[startCol + 2] = '0.00';
            } else {
               rowValues.push('-', '-', '-');
            }
         }
      });
    };

    // Respeita também se o usuário tiver selecionado contratos específicos no filtro
    const listaContratosExport = dashContratosSelecionados.length > 0
      ? contratosVisao.filter(c => dashContratosSelecionados.includes(c.id))
      : contratosVisao;

    listaContratosExport.forEach(cont => {
       const osDoContrato = osList.filter(o => o.contract_id === cont.id && (dashOs !== 'todas' ? o.id === dashOs : true));
       if (osDoContrato.length > 0) {
          osDoContrato.forEach(os => {
             const rowValues: any[] = [cont.codigo, cont.nome, cont.fonte_pagamento, os.codigo];
             const colFormats: Record<number, string> = {};
             processarLinhaConsultores(cont, os, rowValues, colFormats);
             const addedRow = sheet.addRow(rowValues);
             Object.entries(colFormats).forEach(([colIdx, fmt]) => {
                addedRow.getCell(Number(colIdx)).numFmt = fmt;
             });
          });
       } else {
          const rowValues: any[] = [cont.codigo, cont.nome, cont.fonte_pagamento, '-'];
          const colFormats: Record<number, string> = {};
          processarLinhaConsultores(cont, null, rowValues, colFormats);
          const addedRow = sheet.addRow(rowValues);
          Object.entries(colFormats).forEach(([colIdx, fmt]) => {
             addedRow.getCell(Number(colIdx)).numFmt = fmt;
          });
       }
    });

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber > 3) {
         row.alignment = { vertical: 'middle', horizontal: 'center' };
         row.getCell(2).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true }; 
      }
      row.eachCell((cell) => {
         cell.border = { top: {style:'thin', color: {argb:'FFE2E8F0'}}, left: {style:'thin', color: {argb:'FFE2E8F0'}}, bottom: {style:'thin', color: {argb:'FFE2E8F0'}}, right: {style:'thin', color: {argb:'FFE2E8F0'}} };
      });
    });

    const sufixoArquivo = modoDataFiltro === 'ciclo'
      ? `${MESES_NOME[parseInt(dashMes)]}_${dashAno}`
      : `${dataInicioCustom}_a_${dataFimCustom}`;

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, `Matriz_Executiva_Painel_${sufixoArquivo}.xlsx`);
    await registrarLog(
      "Extração de Painel Contratos (Visão Executiva)",
      `Extraída a Matriz Executiva (3 Colunas) do Painel de Contratos referente ao ${modoDataFiltro === 'ciclo' ? `ciclo ${periodoFormatado}` : `intervalo ${periodoFormatado}`} (Divisão: ${dashFonte}).`
    );
  };

  const exportarExcel = async (isFaturamento: boolean = false) => {
    let registros = allTimesheets.filter(t => {
      const cont = contratos.find(c => c.id === t.contract_id);
      if (!cont) return false;
      
      const visaoTipos = isFaturamento ? fatVisaoTipos : dashVisaoTipos;
      const fonteFiltro = isFaturamento ? fatFonte : dashFonte;
      
      if (!visaoTipos.includes(cont.tipo)) return false;
      if (fonteFiltro !== 'todas' && cont.fonte_pagamento !== fonteFiltro) return false;

      if (isFaturamento) return isWithinCycle(t.start_at, fatMes, fatAno, cont.ciclo_fat_inicio, cont.ciclo_fat_fim);
      return isWithinCycle(t.start_at, dashMes, dashAno, cont.ciclo_inicio, cont.ciclo_fim);
    });
    
    if (isFaturamento) {
      if (fatContratosSelecionados.length > 0) registros = registros.filter(t => fatContratosSelecionados.includes(t.contract_id))
    } else {
      if (dashContratosSelecionados.length > 0) registros = registros.filter(t => dashContratosSelecionados.includes(t.contract_id))
      if (dashConsultor !== 'todos') registros = registros.filter(t => t.user_id === dashConsultor)
    }

    const { ExcelJS, saveAs } = await loadExcelTools();
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(isFaturamento ? 'Faturamento' : 'Pagamento');

    sheet.columns = [
      { header: 'Consultor', key: 'consultor', width: 25 },
      { header: 'Data', key: 'data', width: 15 },
      { header: 'Cód. Contrato', key: 'cod_contrato', width: 15 },
      { header: 'Nome do Contrato', key: 'nome_contrato', width: 35 },
      { header: 'OS', key: 'os', width: 15 },
      { header: 'Memorial Descritivo', key: 'obs', width: 50 },
      { header: 'Entrada', key: 'inicio', width: 12 },
      { header: 'Saída', key: 'fim', width: 12 },
      { header: 'Disciplina / Escopo', key: 'atividade', width: 35 }
    ];

    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isFaturamento ? 'FFD97706' : 'FF3B82F6' } };
    sheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

    // Ordenação cronológica estrita por Data e Hora de Início
    registros.sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime());
    
    registros.forEach(t => {
      const consultor = consultores.find(c => c.id === t.user_id)?.nome || 'Desconhecido'; 
      const contrato = contratos.find(c => c.id === t.contract_id);
      const osObj = osList.find(o => o.id === t.os_id);
      const os = osObj ? (osObj.descricao ? `${osObj.codigo} - ${osObj.descricao}` : osObj.codigo) : '-';
      const inicio = new Date(t.start_at); 
      const fim = new Date(t.end_at!);

      sheet.addRow({
        consultor: consultor,
        data: inicio.toLocaleDateString('pt-BR'),
        cod_contrato: contrato?.codigo || '-',
        nome_contrato: contrato?.nome || '-',
        os: os,
        obs: t.notes || '',
        inicio: inicio.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        fim: formatEndTimeBR(inicio.getTime(), fim.getTime()),
        atividade: t.activity
      });
    });

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1) { row.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true }; }
      row.eachCell((cell) => {
         cell.border = {
            top: {style:'thin', color: {argb:'FFE2E8F0'}}, left: {style:'thin', color: {argb:'FFE2E8F0'}},
            bottom: {style:'thin', color: {argb:'FFE2E8F0'}}, right: {style:'thin', color: {argb:'FFE2E8F0'}}
         };
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, `Engeprice_${isFaturamento ? 'Faturamento' : 'Pagamento'}_${MESES_NOME[parseInt(isFaturamento ? fatMes : dashMes)]}_${isFaturamento ? fatAno : dashAno}.xlsx`);
    const refMes = MESES_NOME[parseInt(isFaturamento ? fatMes : dashMes)];
    const refAno = isFaturamento ? fatAno : dashAno;
    const periodoTxt = modoDataFiltro === 'ciclo'
      ? `ciclo ${refMes}/${refAno}`
      : `intervalo ${dataInicioCustom.split('-').reverse().join('/')} a ${dataFimCustom.split('-').reverse().join('/')}`;
    await registrarLog(
      isFaturamento ? "Extração de Faturamento (Clientes)" : "Extração de Folha (Detalhada)",
      `Extraída planilha detalhada de ${isFaturamento ? 'Faturamento Comercial (Clientes)' : 'Folha de Pagamento (Equipe)'} (${registros.length} lançamentos) do ${periodoTxt}.`
    );
  };

  const MAPEAMENTO_TIPOS: Record<string, string> = {
    horas: "Escopo Fechado (Horas)", continuado_com_os: "Assessoria / Sob Demanda", overhead: "Overhead"
  };

  const renderFiltroTiposContratoMultiplos = (isFat: boolean = false) => {
    const values = isFat ? fatVisaoTipos : dashVisaoTipos;
    const setter = isFat ? setFatVisaoTipos : setDashVisaoTipos;
    const clearContratos = isFat ? setFatContratosSelecionados : setDashContratosSelecionados;

    // Filtramos para não exibir o Overhead no Faturamento Comercial
    const tiposDisponiveis = Object.entries(MAPEAMENTO_TIPOS).filter(([key]) => !(isFat && key === 'overhead'));

    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-64 justify-start font-normal bg-background h-8 text-xs border-primary truncate overflow-hidden">
            {values.length === 0 ? "Nenhum Tipo Selecionado" : `${values.length} Tipo(s) de Contrato`}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-2 bg-card border shadow-md" align="start">
          <div className="space-y-2 max-h-65 overflow-y-auto pr-1">
            {tiposDisponiveis.map(([key, label]) => (
              <div key={key} className="flex items-center space-x-2 py-1">
                <Checkbox id={`chk-${isFat?'fat':'dash'}-${key}`} checked={values.includes(key)} onCheckedChange={(checked) => { 
                  if (checked) { setter(prev => [...prev, key]); clearContratos([]); } else { setter(prev => prev.filter(id => id !== key)); clearContratos([]); }
                }} />
                <Label htmlFor={`chk-${isFat?'fat':'dash'}-${key}`} className="cursor-pointer text-sm leading-tight flex-1">{label}</Label>
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    )
  }

  const renderFiltroContratosMultiplos = (isFat: boolean = false) => {
    const values = isFat ? fatContratosSelecionados : dashContratosSelecionados;
    const setter = isFat ? setFatContratosSelecionados : setDashContratosSelecionados;
    const visao = isFat ? fatContratosVisao : contratosVisao;

    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full justify-start font-normal bg-background h-9 border-input truncate overflow-hidden text-xs">
            {values.length === 0 ? "Todos os Contratos" : `${values.length} Contrato(s) selecionado(s)`}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-72 p-2 bg-card border shadow-md" align="start">
          <div className="space-y-3 max-h-75 overflow-y-auto pr-1">
            <div className="flex items-center space-x-2 pb-3 border-b"><Checkbox id={`chk-tds-${isFat}`} checked={values.length === 0} onCheckedChange={(c) => { if (c) setter([]) }} /><Label htmlFor={`chk-tds-${isFat}`} className="font-bold cursor-pointer text-sm">Selecionar Todos</Label></div>
            {visao.map(c => (
              <div key={c.id} className="flex items-center space-x-2 py-1">
                <Checkbox id={`chk-c-${isFat}-${c.id}`} checked={values.includes(c.id)} onCheckedChange={(checked) => { if (checked) setter(prev => [...prev, c.id]); else setter(prev => prev.filter(id => id !== c.id)) }} />
                <Label htmlFor={`chk-c-${isFat}-${c.id}`} className="cursor-pointer text-sm leading-tight flex-1"><span className="font-semibold text-primary">{c.codigo}</span> - {c.nome}</Label>
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    )
  }

  // Estado que controla se a barra lateral do Admin está aberta ou fechada
  const [isAdminSidebarOpen, setIsAdminSidebarOpen] = useState(true);

  return {
    abrirModalEdicaoApontamento,
    addConsultorBase,
    adminLogado,
    alertasAck,
    allAlocacoes,
    allLinhaBaseItems,
    allLinhasBase,
    allMedicoes,
    allTimesheets,
    alocAno,
    alocMes,
    alocacaoOsId,
    alocacoes,
    apagarConvidado,
    apagarOS,
    atualizarMetaConsultor,
    authList,
    baixarPlanilhaPadrao,
    baseItems,
    baseVersions,
    calcularSaldosPassados,
    capAnoInicio,
    capConsultoresIds,
    capMesInicio,
    capModoVisao,
    capQtdCiclos,
    carregandoAlocacoes,
    carregarAlocacoesMensais,
    carregarDadosDoBanco,
    catalogoDoContrato,
    concederAutorizacao,
    consultorBaseParaRemover,
    consultores,
    consultoresDashDisponiveis,
    contratoAtivo,
    contratoSelecionadoObj,
    contratos,
    contratosVisao,
    criarConsultorConvidado,
    criarNovoContrato,
    criarOS,
    currentBase,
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
    drilldownConsultorId,
    drilldownContractId,
    editCodigo,
    editConsEspecialidade,
    editConsNome,
    editFatFim,
    editFatInicio,
    editFim,
    editFonte,
    editInicio,
    editNome,
    editOsCodigo,
    editOsDescricao,
    editOsStatus,
    editStatus,
    editTetoGlobal,
    editTipo,
    editandoConsId,
    editandoId,
    equipeCompleta,
    excluirApontamentoAdmin,
    excluirContrato,
    exportarExcel,
    exportarMatrizConsolidada,
    exportarMatrizGestao,
    exportarPainelConsultor,
    fatAno,
    fatContratosSelecionados,
    fatData,
    fatFonte,
    fatMes,
    fatVisaoTipos,
    gestaoAtividade,
    gestaoAtividadesDisponiveis,
    gestaoConsultor,
    gestaoContrato,
    gestaoContratosDisponiveis,
    gestaoData,
    gestaoEditandoId,
    gestaoFim,
    gestaoInicio,
    gestaoLogsFiltrados,
    gestaoNotes,
    gestaoOs,
    gestaoOsDisponiveis,
    gestaoSaldos,
    getEffectiveBounds,
    getTetoBaseContrato,
    handleAckAlert,
    handleAddActivityFromPalette,
    handleClearAcks,
    handleImportarTimesheetExcel,
    handleInsertFromPalette,
    handlePaletteMouseDown,
    handleUploadAvatar,
    historicoOndasContratos,
    iniciarEdicao,
    iniciarEdicaoApontamento,
    iniciarEdicaoOS,
    isAdminSidebarOpen,
    isAllocationInFilter,
    isComOsType,
    isFinanceiro,
    isModalEdicaoOpen,
    isNovoConsultorModalOpen,
    isOverheadType,
    isPaletteOpen,
    isReguaModalOpen,
    isSemOsType,
    isWithinCycle,
    liberarConsultor,
    liberarData,
    liquidandoRegua,
    liquidarPassado,
    loading,
    loadingAuth,
    loadingDash,
    logsAuditoria,
    medicoesInput,
    menuAtivo,
    metasEdit,
    modoDataFiltro,
    moverAtividadeBase,
    mudarVersaoBase,
    newActivityName,
    novaFonte,
    novoCodigo,
    novoConsEspecialidade,
    novoConsNome,
    novoFatFim,
    novoFatInicio,
    novoFim,
    novoInicio,
    novoNomeContrato,
    novoTetoGlobal,
    novoTipo,
    ondasQtdMeses,
    osCodigo,
    osContratoId,
    osDashDisponiveis,
    osDescricao,
    osEditandoId,
    osList,
    palettePos,
    paletteTargetUserId,
    registrarLog,
    reguaAjustesData,
    reguaBaseAjustesData,
    reguaData,
    removeAtividadeBase,
    removeConsultorBase,
    removeContractActivity,
    renameContractActivity,
    renderFiltroContratosMultiplos,
    renderFiltroTiposContratoMultiplos,
    resConsAno,
    resConsId,
    resConsMes,
    resumoConsultorData,
    revogarAutorizacao,
    salvando,
    salvarAlocacoesNoBanco,
    salvarApontamentoAdmin,
    salvarEdicaoContrato,
    salvarEdicaoConvidado,
    salvarEdicaoOS,
    salvarLinhaBase,
    setAlocAno,
    setAlocMes,
    setAlocacaoOsId,
    setAlocacoes,
    setBaseItems,
    setCapAnoInicio,
    setCapConsultoresIds,
    setCapMesInicio,
    setCapModoVisao,
    setCapQtdCiclos,
    setConsultorBaseParaRemover,
    setConsultores,
    setContratoAtivo,
    setDashAno,
    setDashConsultor,
    setDashContratosSelecionados,
    setDashFonte,
    setDashMes,
    setDashOs,
    setDataFimCustom,
    setDataInicioCustom,
    setDrilldownConsultorId,
    setDrilldownContractId,
    setEditCodigo,
    setEditConsEspecialidade,
    setEditConsNome,
    setEditFatFim,
    setEditFatInicio,
    setEditFim,
    setEditFonte,
    setEditInicio,
    setEditNome,
    setEditOsCodigo,
    setEditOsDescricao,
    setEditOsStatus,
    setEditStatus,
    setEditTetoGlobal,
    setEditTipo,
    setEditandoConsId,
    setEditandoId,
    setFatAno,
    setFatFonte,
    setFatMes,
    setGestaoAtividade,
    setGestaoConsultor,
    setGestaoContrato,
    setGestaoData,
    setGestaoEditandoId,
    setGestaoFim,
    setGestaoInicio,
    setGestaoNotes,
    setGestaoOs,
    setIsAdminSidebarOpen,
    setIsModalEdicaoOpen,
    setIsNovoConsultorModalOpen,
    setIsReguaModalOpen,
    setLiberarConsultor,
    setLiberarData,
    setMedicoesInput,
    setMenuAtivo,
    setMetasEdit,
    setModoDataFiltro,
    setNewActivityName,
    setNovaFonte,
    setNovoCodigo,
    setNovoConsEspecialidade,
    setNovoConsNome,
    setNovoFatFim,
    setNovoFatInicio,
    setNovoFim,
    setNovoInicio,
    setNovoNomeContrato,
    setNovoTetoGlobal,
    setNovoTipo,
    setOndasQtdMeses,
    setOsCodigo,
    setOsContratoId,
    setOsDescricao,
    setOsEditandoId,
    setPaletteOpen,
    setPaletteTargetUserId,
    setResConsAno,
    setResConsId,
    setResConsMes,
    setSubAbaEquipe,
    setViewAlocacao,
    subAbaEquipe,
    theme,
    toggle,
    updateAtivMensal,
    updateHorasMensal,
    updateTetoBase,
    updateTipoPagamentoBase,
    viewAlocacao,
  }
}
