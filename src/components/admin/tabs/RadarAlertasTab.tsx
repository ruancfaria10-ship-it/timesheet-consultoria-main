// src/components/admin/tabs/RadarAlertasTab.tsx
// Aba Radar de Alertas Executivos com saúde de contratos e ritmo de alocação da equipe.

import React from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { getCycleBoundsForContract } from '@/lib/date-cycles'
import { Check, AlertTriangle, Activity } from 'lucide-react'
import { useAdmin } from '../AdminContext'

export default function RadarAlertasTab() {
  const {
    alertasAck,
    allAlocacoes,
    allTimesheets,
    consultores,
    contratos,
    dashAno,
    dashMes,
    getTetoBaseContrato,
    handleAckAlert,
    handleClearAcks,
    osList,
    setAlocAno,
    setAlocMes,
    setDashContratosSelecionados,
    setDashOs,
    setMenuAtivo,
  } = useAdmin()

  return (
    (() => {
            const listaAlertasContratos: any[] = [];
            const listaAlertasConsultores: any[] = [];

            // --- 1. ALERTAS DE VIDA ÚTIL DO CONTRATO / OS (50% e 80%) ---
            contratos.filter(c => c.status_ativo && c.tipo !== 'overhead').forEach(c => {
              const tetoBase = Number(c.teto_global_horas > 0 ? c.teto_global_horas : getTetoBaseContrato(c.id));
              const gastoVida = allTimesheets
                .filter(t => t.contract_id === c.id)
                .reduce((sum, t) => sum + ((new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()) / 3600000), 0);

              if (tetoBase > 0) {
                const perc = (gastoVida / tetoBase) * 100;
                if (perc >= 80) {
                  listaAlertasContratos.push({
                    alertaId: `ct-${c.id}`, // 🌟 Adicione esta linha em todos os push de Contrato
                    tipo: 'critico',
                    titulo: `Contrato em Risco (80%): ${c.codigo} — ${c.nome}`,
                    desc: `Consumido ${gastoVida.toFixed(1)}h de ${tetoBase.toFixed(1)}h (${perc.toFixed(1)}%). Avaliar fechamento ou aditivo.`,
                    contractId: c.id
                  });
                } else if (perc >= 50) {
                  listaAlertasContratos.push({
                    alertaId: `ct-${c.id}`, // 🌟 Adicione esta linha em todos os push de Contrato
                    tipo: 'atencao',
                    titulo: `Checkpoint de Contrato (50%): ${c.codigo} — ${c.nome}`,
                    desc: `Consumido ${gastoVida.toFixed(1)}h de ${tetoBase.toFixed(1)}h (${perc.toFixed(1)}%). Checar se a entrega está nos trilhos.`,
                    contractId: c.id
                  });
                }
              }

              // Se for Assessoria (continuado_com_os), checa também cada OS individualmente
              if (c.tipo === 'continuado_com_os') {
                osList.filter(o => o.contract_id === c.id && o.status_ativa).forEach(os => {
                  const prevOs = Number(os.horas_previstas || 0);
                  const gastoOs = allTimesheets
                    .filter(t => t.os_id === os.id)
                    .reduce((sum, t) => sum + ((new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()) / 3600000), 0);

                  if (prevOs > 0) {
                    const percOs = (gastoOs / prevOs) * 100;
                    if (percOs >= 80) {
                      listaAlertasContratos.push({
                        alertaId: `os-${os.id}`, // 🌟 Adicione esta linha em todos os push de OS
                        tipo: 'critico',
                        titulo: `OS em Risco (80%): ${os.codigo} ${os.descricao ? '- ' + os.descricao : ''}`,
                        desc: `Contrato: ${c.codigo} — ${c.nome}. Demanda consumiu ${gastoOs.toFixed(1)}h de ${prevOs.toFixed(1)}h (${percOs.toFixed(1)}%).`,
                        contractId: c.id,
                        osId: os.id
                      });
                    } else if (percOs >= 50) {
                      listaAlertasContratos.push({
                        alertaId: `os-${os.id}`, // 🌟 Adicione esta linha em todos os push de OS
                        tipo: 'atencao',
                        titulo: `Checkpoint de OS (50%): ${os.codigo} ${os.descricao ? '- ' + os.descricao : ''}`,
                        desc: `Contrato: ${c.codigo} — ${c.nome}. Demanda consumiu ${gastoOs.toFixed(1)}h de ${prevOs.toFixed(1)}h (${percOs.toFixed(1)}%).`,
                        contractId: c.id,
                        osId: os.id
                      });
                    }
                  }
                });
              }
            });

            // --- 2. ALERTAS DE CONSUMO DA EQUIPE (NO CICLO ATUAL) ---
            const agora = new Date();
            let mesAtualNum = agora.getMonth();
            let anoAtualNum = agora.getFullYear();
            
            // Lógica do Ciclo Engeprice: Passou do dia 25, já estamos no ciclo do mês seguinte
            if (agora.getDate() >= 25) {
              mesAtualNum = mesAtualNum === 11 ? 0 : mesAtualNum + 1;
              if (mesAtualNum === 0) anoAtualNum++;
            }
            const sMes = mesAtualNum.toString();
            const sAno = anoAtualNum.toString();

            // Cálculo do avanço temporal do ciclo (Dia 25 a Dia 24)
            let mesInicio = agora.getMonth();
            let anoInicio = agora.getFullYear();
            if (agora.getDate() < 25) {
                mesInicio = mesInicio === 0 ? 11 : mesInicio - 1;
                if (mesInicio === 11) anoInicio--;
            }
            const dataInicioCiclo = new Date(anoInicio, mesInicio, 25, 0, 0, 0).getTime();
            let mesFim = mesInicio === 11 ? 0 : mesInicio + 1;
            let anoFim = mesInicio === 11 ? anoInicio + 1 : anoInicio;
            const dataFimCiclo = new Date(anoFim, mesFim, 24, 23, 59, 59, 999).getTime();
            
            const tempoTotalCiclo = dataFimCiclo - dataInicioCiclo;
            const tempoDecorrido = agora.getTime() - dataInicioCiclo;
            const avancoCicloPerc = Math.min(100, Math.max(0, (tempoDecorrido / tempoTotalCiclo) * 100));

            consultores.filter(u => u.status_ativo).forEach(u => {
              let orcadoTotal = 0;
              let gastoTotal = 0;

              // Agrupa todos os contratos que o consultor interagiu neste ciclo (via alocação ou apontamento)
              const cEnvolvidos = new Set<string>();
              
              allAlocacoes.filter(a => a.user_id === u.id && a.mes === sMes && a.ano === sAno && contratos.find(c=>c.id===a.contract_id)?.status_ativo).forEach(a => cEnvolvidos.add(a.contract_id));
              
              allTimesheets.filter(t => t.user_id === u.id).forEach(t => {
                 const cObj = contratos.find(c => c.id === t.contract_id);
                 if (cObj?.status_ativo) {
                    const cb = getCycleBoundsForContract(cObj.ciclo_inicio, cObj.ciclo_fim, sMes, sAno);
                    if (new Date(t.start_at).getTime() >= cb.start && new Date(t.start_at).getTime() <= cb.end) {
                        cEnvolvidos.add(cObj.id);
                    }
                 }
              });

              cEnvolvidos.forEach(cid => {
                 const cObj = contratos.find(c => c.id === cid);
                 if (!cObj || cObj.tipo === 'fechado') return; 
                 
                 const cb = getCycleBoundsForContract(cObj.ciclo_inicio, cObj.ciclo_fim, sMes, sAno);
                 const tContrato = allTimesheets.filter(t => t.user_id === u.id && t.contract_id === cid && new Date(t.start_at).getTime() >= cb.start && new Date(t.start_at).getTime() <= cb.end);
                 const aContrato = allAlocacoes.filter(a => a.user_id === u.id && a.contract_id === cid && a.mes === sMes && a.ano === sAno && a.atividade !== 'Preço Fechado (Medição)');

                 const osEnvolvidas = new Set<string | null>();
                 tContrato.forEach(t => osEnvolvidas.add(t.os_id || null));
                 aContrato.forEach(a => osEnvolvidas.add(a.os_id || null));

                 osEnvolvidas.forEach(osid => {
                    let tOs = tContrato; let aOs = aContrato;
                    if (cObj.tipo === 'continuado_com_os') {
                       tOs = tContrato.filter(t => t.os_id === osid);
                       aOs = aContrato.filter(a => a.os_id === osid);
                    }
                    
                    const gastoH = tOs.reduce((sum, t) => sum + (new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()), 0) / 3600000;
                    
                    // 🌟 FASE 2: FIM DO INFINITO NO RADAR DE EQUIPE
                    const orcadoH = aOs.reduce((sum, a) => sum + Number(a.horas_disponiveis), 0);

                    if (orcadoH > 0 || gastoH > 0) {
                       orcadoTotal += orcadoH;
                       gastoTotal += gastoH;
                    }
                 });
              });

              if (orcadoTotal > 0) {
                 const percConsultor = (gastoTotal / orcadoTotal) * 100;
                 
                 // Compara o consumo com o tempo decorrido do ciclo (Margem de 5%)
                 const isAcelerado = percConsultor > (avancoCicloPerc + 5);
                 const analiseRitmo = isAcelerado 
                    ? "O consumo de horas está acelerado em relação ao tempo do ciclo." 
                    : "O ritmo de consumo de horas está dentro do esperado.";

                 if (percConsultor >= 80) {
                    listaAlertasConsultores.push({
                      alertaId: `usr-${u.id}`, // 🌟 Adicione esta linha em todos os push de Consultores
                       tipo: 'critico',
                       titulo: `Risco de Estouro (Consumo: ${percConsultor.toFixed(0)}% | Tempo do Ciclo: ${avancoCicloPerc.toFixed(0)}%) — ${u.nome}`,
                       desc: `Consumiu ${gastoTotal.toFixed(1)}h de ${orcadoTotal.toFixed(1)}h. ${analiseRitmo}`,
                       userId: u.id
                    });
                 } else if (percConsultor >= 50) {
                    listaAlertasConsultores.push({
                      alertaId: `usr-${u.id}`, // 🌟 Adicione esta linha em todos os push de Consultores
                       tipo: 'atencao',
                       titulo: `Checkpoint (Consumo: ${percConsultor.toFixed(0)}% | Tempo do Ciclo: ${avancoCicloPerc.toFixed(0)}%) — ${u.nome}`,
                       desc: `Consumiu ${gastoTotal.toFixed(1)}h de ${orcadoTotal.toFixed(1)}h. ${analiseRitmo}`,
                       userId: u.id
                    });
                 }
              }
            });
            // 🌟 FASE 4: Ordenar alertas Críticos (Vermelhos) primeiro
            listaAlertasContratos.sort((a, b) => a.tipo === 'critico' ? -1 : 1);
            listaAlertasConsultores.sort((a, b) => a.tipo === 'critico' ? -1 : 1);

            const visiveisContratos = listaAlertasContratos.filter(a => alertasAck[a.alertaId] !== a.tipo);
            const visiveisConsultores = listaAlertasConsultores.filter(a => alertasAck[a.alertaId] !== a.tipo);
            const ocultosCount = (listaAlertasContratos.length - visiveisContratos.length) + (listaAlertasConsultores.length - visiveisConsultores.length);

            return (
              <div className="space-y-8 animate-in fade-in-50">
                {/* CABEÇALHO DO RADAR */}
                <div className="bg-linear-to-r from-primary/10 via-background to-transparent p-6 rounded-2xl border border-primary/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <Badge className="bg-primary text-white font-mono uppercase text-[10px] mb-1.5 border-none">GOVERNANÇA EXECUTIVA</Badge>
                    <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">Radar de Alertas</h2>
                  </div>
                  {ocultosCount > 0 && (
                    <Button variant="outline" size="sm" onClick={handleClearAcks} className="text-xs h-8 text-muted-foreground hover:text-foreground">
                      Restaurar {ocultosCount} Alertas Ocultos
                    </Button>
                  )}
                </div>

                {/* --- SEÇÃO 1: ALERTAS DE VIDA ÚTIL (CONTRATOS E OSs) --- */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 border-b pb-2">
                    <span>1. Saúde de Contratos e Demandas (Vida Útil)</span>
                    <Badge variant="secondary" className="font-mono">{visiveisContratos.length}</Badge>
                  </h3>

                  {visiveisContratos.length === 0 ? (
                    <div className="p-8 text-center border border-dashed rounded-2xl bg-card text-muted-foreground text-xs">
                      Nenhum contrato ou OS atingiu os marcos de 50% ou 80% de consumo da vida útil no momento.
                    </div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {visiveisContratos.map((a, i) => (
                        <div key={i} className={`p-4 rounded-xl border flex flex-col justify-between gap-4 shadow-xs transition-all ${
                          a.tipo === 'critico' ? 'bg-red-500/5 border-red-500/20' : 'bg-amber-500/5 border-amber-500/20'
                        }`}>
                          <div className="flex items-start gap-3">
                            <div className={`mt-0.5 p-2 rounded-lg shrink-0 ${a.tipo === 'critico' ? 'bg-red-500/10 text-red-600' : 'bg-amber-500/10 text-amber-600'}`}>
                               <AlertTriangle className="w-4 h-4" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className={`text-sm font-bold ${a.tipo === 'critico' ? 'text-red-700 dark:text-red-400' : 'text-amber-700 dark:text-amber-400'}`}>
                                  {a.titulo}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground/90 font-medium leading-relaxed">{a.desc}</p>
                            </div>
                          </div>

                          <div className="flex justify-between items-center pt-3 mt-1 border-t border-dashed border-border/60">
                            <Button size="sm" variant="ghost" className="text-xs h-8 text-muted-foreground hover:bg-muted/50" onClick={() => handleAckAlert(a.alertaId, a.tipo)}>
                              <Check className="w-3.5 h-3.5 mr-1" /> Marcar Ciente
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="text-xs h-8 gap-1.5 border-primary/30 hover:bg-primary/10 text-primary"
                              onClick={() => {
                                setDashContratosSelecionados([a.contractId]);
                                if (a.osId) setDashOs(a.osId);
                                setMenuAtivo('dash-global');
                              }}
                            >
                              <span>Ver Visão Global</span>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* --- SEÇÃO 2: ALERTAS DE CONSUMO MENSAL DO CONSULTOR --- */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 border-b pb-2">
                    <span>2. Consumo de Alocação da Equipe (Tempo do Ciclo: {avancoCicloPerc.toFixed(0)}%)</span>
                    <Badge variant="secondary" className="font-mono">{visiveisConsultores.length}</Badge>
                  </h3>

                  {visiveisConsultores.length === 0 ? (
                    <div className="p-8 text-center border border-dashed rounded-2xl bg-card text-muted-foreground text-xs">
                      Nenhum consultor atingiu 50% ou 80% da sua alocação no mês selecionado.
                    </div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {visiveisConsultores.map((a, i) => (
                        <div key={i} className={`p-4 rounded-xl border flex flex-col justify-between gap-4 shadow-xs transition-all ${
                          a.tipo === 'critico' ? 'bg-red-500/5 border-red-500/20' : 'bg-blue-500/5 border-blue-500/20'
                        }`}>
                          <div className="flex items-start gap-3">
                            <div className={`mt-0.5 p-2 rounded-lg shrink-0 ${a.tipo === 'critico' ? 'bg-red-500/10 text-red-600' : 'bg-blue-500/10 text-blue-600'}`}>
                               <Activity className="w-4 h-4" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className={`text-sm font-bold ${a.tipo === 'critico' ? 'text-red-700 dark:text-red-400' : 'text-blue-700 dark:text-blue-400'}`}>
                                  {a.titulo}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground/90 font-medium leading-relaxed">{a.desc}</p>
                            </div>
                          </div>

                          <div className="flex justify-between items-center pt-3 mt-1 border-t border-dashed border-border/60">
                            <Button size="sm" variant="ghost" className="text-xs h-8 text-muted-foreground hover:bg-muted/50" onClick={() => handleAckAlert(a.alertaId, a.tipo)}>
                              <Check className="w-3.5 h-3.5 mr-1" /> Marcar Ciente
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="text-xs h-8 gap-1.5 border-primary/30 hover:bg-primary/10 text-primary"
                              onClick={() => {
                                setAlocMes(dashMes);
                                setAlocAno(dashAno);
                                setMenuAtivo('alocacoes');
                              }}
                            >
                              <span>Ajustar Matriz</span>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
              </div>
            );
          })()
  )
}
