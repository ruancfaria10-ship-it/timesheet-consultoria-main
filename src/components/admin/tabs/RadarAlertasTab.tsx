// src/components/admin/tabs/RadarAlertasTab.tsx
// Aba Radar de Alertas Executivos com saúde de contratos, ritmo de alocação da
// equipe, cards de resumo e filtros por severidade, busca e status "Ciente".

import React, { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { getCycleBoundsForContract } from '@/lib/date-cycles'
import { formatHoursBR } from '@/lib/format'
import { Check, AlertTriangle, Activity, Search, Eye, EyeOff } from 'lucide-react'
import { useAdmin } from '../AdminContext'

type AlertaItem = {
  alertaId: string
  tipo: 'critico' | 'atencao'
  titulo: string
  desc: string
  contractId?: string
  osId?: string
  userId?: string
}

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

  const [busca, setBusca] = useState('')
  const [severidade, setSeveridade] = useState<'todos' | 'critico' | 'atencao'>('todos')
  const [mostrarCientes, setMostrarCientes] = useState(false)

  const { listaAlertasContratos, listaAlertasConsultores, avancoCicloPerc } = useMemo(() => {
    const contratosArr: AlertaItem[] = []
    const consultoresArr: AlertaItem[] = []

    // --- 1. ALERTAS DE VIDA ÚTIL DO CONTRATO / OS (50% e 80%) ---
    contratos
      .filter((c) => c.status_ativo && c.tipo !== 'overhead')
      .forEach((c) => {
        const tetoBase = Number(
          c.teto_global_horas > 0 ? c.teto_global_horas : getTetoBaseContrato(c.id),
        )
        const gastoVida = allTimesheets
          .filter((t) => t.contract_id === c.id)
          .reduce(
            (sum, t) =>
              sum + (new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()) / 3600000,
            0,
          )

        if (tetoBase > 0) {
          const perc = (gastoVida / tetoBase) * 100
          if (perc >= 80) {
            contratosArr.push({
              alertaId: `ct-${c.id}`,
              tipo: 'critico',
              titulo: `Contrato em Risco (80%): ${c.codigo} — ${c.nome}`,
              desc: `Consumido ${formatHoursBR(gastoVida)} de ${formatHoursBR(tetoBase)} (${perc.toFixed(1).replace('.', ',')}%). Avaliar fechamento ou aditivo.`,
              contractId: c.id,
            })
          } else if (perc >= 50) {
            contratosArr.push({
              alertaId: `ct-${c.id}`,
              tipo: 'atencao',
              titulo: `Checkpoint de Contrato (50%): ${c.codigo} — ${c.nome}`,
              desc: `Consumido ${formatHoursBR(gastoVida)} de ${formatHoursBR(tetoBase)} (${perc.toFixed(1).replace('.', ',')}%). Checar se a entrega está nos trilhos.`,
              contractId: c.id,
            })
          }
        }

        if (c.tipo === 'continuado_com_os') {
          osList
            .filter((o) => o.contract_id === c.id && o.status_ativa)
            .forEach((os) => {
              const prevOs = Number(os.horas_previstas || 0)
              const gastoOs = allTimesheets
                .filter((t) => t.os_id === os.id)
                .reduce(
                  (sum, t) =>
                    sum +
                    (new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()) /
                      3600000,
                  0,
                )

              if (prevOs > 0) {
                const percOs = (gastoOs / prevOs) * 100
                if (percOs >= 80) {
                  contratosArr.push({
                    alertaId: `os-${os.id}`,
                    tipo: 'critico',
                    titulo: `OS em Risco (80%): ${os.codigo} ${os.descricao ? '- ' + os.descricao : ''}`,
                    desc: `Contrato: ${c.codigo} — ${c.nome}. Demanda consumiu ${formatHoursBR(gastoOs)} de ${formatHoursBR(prevOs)} (${percOs.toFixed(1).replace('.', ',')}%).`,
                    contractId: c.id,
                    osId: os.id,
                  })
                } else if (percOs >= 50) {
                  contratosArr.push({
                    alertaId: `os-${os.id}`,
                    tipo: 'atencao',
                    titulo: `Checkpoint de OS (50%): ${os.codigo} ${os.descricao ? '- ' + os.descricao : ''}`,
                    desc: `Contrato: ${c.codigo} — ${c.nome}. Demanda consumiu ${formatHoursBR(gastoOs)} de ${formatHoursBR(prevOs)} (${percOs.toFixed(1).replace('.', ',')}%).`,
                    contractId: c.id,
                    osId: os.id,
                  })
                }
              }
            })
        }
      })

    // --- 2. ALERTAS DE CONSUMO DA EQUIPE (NO CICLO ATUAL) ---
    const agora = new Date()
    let mesAtualNum = agora.getMonth()
    let anoAtualNum = agora.getFullYear()
    if (agora.getDate() >= 25) {
      mesAtualNum = mesAtualNum === 11 ? 0 : mesAtualNum + 1
      if (mesAtualNum === 0) anoAtualNum++
    }
    const sMes = mesAtualNum.toString()
    const sAno = anoAtualNum.toString()

    let mesInicio = agora.getMonth()
    let anoInicio = agora.getFullYear()
    if (agora.getDate() < 25) {
      mesInicio = mesInicio === 0 ? 11 : mesInicio - 1
      if (mesInicio === 11) anoInicio--
    }
    const dataInicioCiclo = new Date(anoInicio, mesInicio, 25, 0, 0, 0).getTime()
    const mesFim = mesInicio === 11 ? 0 : mesInicio + 1
    const anoFim = mesInicio === 11 ? anoInicio + 1 : anoInicio
    const dataFimCiclo = new Date(anoFim, mesFim, 24, 23, 59, 59, 999).getTime()
    const avanco = Math.min(
      100,
      Math.max(0, ((agora.getTime() - dataInicioCiclo) / (dataFimCiclo - dataInicioCiclo)) * 100),
    )

    consultores
      .filter((u) => u.status_ativo)
      .forEach((u) => {
        let orcadoTotal = 0
        let gastoTotal = 0
        const cEnvolvidos = new Set<string>()

        allAlocacoes
          .filter(
            (a) =>
              a.user_id === u.id &&
              a.mes === sMes &&
              a.ano === sAno &&
              contratos.find((c) => c.id === a.contract_id)?.status_ativo,
          )
          .forEach((a) => cEnvolvidos.add(a.contract_id))

        allTimesheets
          .filter((t) => t.user_id === u.id)
          .forEach((t) => {
            const cObj = contratos.find((c) => c.id === t.contract_id)
            if (cObj?.status_ativo) {
              const cb = getCycleBoundsForContract(cObj.ciclo_inicio, cObj.ciclo_fim, sMes, sAno)
              if (
                new Date(t.start_at).getTime() >= cb.start &&
                new Date(t.start_at).getTime() <= cb.end
              ) {
                cEnvolvidos.add(cObj.id)
              }
            }
          })

        cEnvolvidos.forEach((cid) => {
          const cObj = contratos.find((c) => c.id === cid)
          if (!cObj || cObj.tipo === 'fechado') return
          const cb = getCycleBoundsForContract(cObj.ciclo_inicio, cObj.ciclo_fim, sMes, sAno)
          const tContrato = allTimesheets.filter(
            (t) =>
              t.user_id === u.id &&
              t.contract_id === cid &&
              new Date(t.start_at).getTime() >= cb.start &&
              new Date(t.start_at).getTime() <= cb.end,
          )
          const aContrato = allAlocacoes.filter(
            (a) =>
              a.user_id === u.id &&
              a.contract_id === cid &&
              a.mes === sMes &&
              a.ano === sAno &&
              a.atividade !== 'Preço Fechado (Medição)',
          )
          const osEnvolvidas = new Set<string | null>()
          tContrato.forEach((t) => osEnvolvidas.add(t.os_id || null))
          aContrato.forEach((a) => osEnvolvidas.add(a.os_id || null))

          osEnvolvidas.forEach((osid) => {
            let tOs = tContrato
            let aOs = aContrato
            if (cObj.tipo === 'continuado_com_os') {
              tOs = tContrato.filter((t) => t.os_id === osid)
              aOs = aContrato.filter((a) => a.os_id === osid)
            }
            const gastoH =
              tOs.reduce(
                (sum, t) =>
                  sum + (new Date(t.end_at || Date.now()).getTime() - new Date(t.start_at).getTime()),
                0,
              ) / 3600000
            const orcadoH = aOs.reduce((sum, a) => sum + Number(a.horas_disponiveis), 0)
            if (orcadoH > 0 || gastoH > 0) {
              orcadoTotal += orcadoH
              gastoTotal += gastoH
            }
          })
        })

        if (orcadoTotal > 0) {
          const percConsultor = (gastoTotal / orcadoTotal) * 100
          const isAcelerado = percConsultor > avanco + 5
          const analiseRitmo = isAcelerado
            ? 'O consumo de horas está acelerado em relação ao tempo do ciclo.'
            : 'O ritmo de consumo de horas está dentro do esperado.'

          if (percConsultor >= 80) {
            consultoresArr.push({
              alertaId: `usr-${u.id}`,
              tipo: 'critico',
              titulo: `Risco de Estouro (Consumo: ${percConsultor.toFixed(0)}% | Ciclo: ${avanco.toFixed(0)}%) — ${u.nome}`,
              desc: `Consumiu ${formatHoursBR(gastoTotal)} de ${formatHoursBR(orcadoTotal)}. ${analiseRitmo}`,
              userId: u.id,
            })
          } else if (percConsultor >= 50) {
            consultoresArr.push({
              alertaId: `usr-${u.id}`,
              tipo: 'atencao',
              titulo: `Checkpoint (Consumo: ${percConsultor.toFixed(0)}% | Ciclo: ${avanco.toFixed(0)}%) — ${u.nome}`,
              desc: `Consumiu ${formatHoursBR(gastoTotal)} de ${formatHoursBR(orcadoTotal)}. ${analiseRitmo}`,
              userId: u.id,
            })
          }
        }
      })

    contratosArr.sort((a, b) => (a.tipo === 'critico' ? -1 : b.tipo === 'critico' ? 1 : 0))
    consultoresArr.sort((a, b) => (a.tipo === 'critico' ? -1 : b.tipo === 'critico' ? 1 : 0))

    return {
      listaAlertasContratos: contratosArr,
      listaAlertasConsultores: consultoresArr,
      avancoCicloPerc: avanco,
    }
  }, [allAlocacoes, allTimesheets, consultores, contratos, getTetoBaseContrato, osList])

  const todosAlertas = [...listaAlertasContratos, ...listaAlertasConsultores]
  const totalCriticos = todosAlertas.filter(
    (a) => a.tipo === 'critico' && alertasAck[a.alertaId] !== a.tipo,
  ).length
  const totalAtencao = todosAlertas.filter(
    (a) => a.tipo === 'atencao' && alertasAck[a.alertaId] !== a.tipo,
  ).length
  const ocultosCount = todosAlertas.filter((a) => alertasAck[a.alertaId] === a.tipo).length

  const aplicarFiltros = (arr: AlertaItem[]) => {
    const q = busca.trim().toLowerCase()
    return arr.filter((a) => {
      const isAck = alertasAck[a.alertaId] === a.tipo
      if (!mostrarCientes && isAck) return false
      if (severidade !== 'todos' && a.tipo !== severidade) return false
      if (q && !`${a.titulo} ${a.desc}`.toLowerCase().includes(q)) return false
      return true
    })
  }

  const visiveisContratos = aplicarFiltros(listaAlertasContratos)
  const visiveisConsultores = aplicarFiltros(listaAlertasConsultores)

  return (
    <div className="space-y-6 animate-in fade-in-50">
      {/* CABEÇALHO + RESUMO EXECUTIVO */}
      <div className="bg-linear-to-r from-primary/10 via-background to-transparent p-6 rounded-2xl border border-primary/20 space-y-5">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <Badge className="bg-primary text-primary-foreground font-mono uppercase text-[10px] mb-1.5 border-none">
              GOVERNANÇA EXECUTIVA
            </Badge>
            <h2 className="text-xl font-bold tracking-tight text-foreground">Radar de Alertas</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Acompanhamento de contratos, OSs e ritmo da equipe (ciclo em {avancoCicloPerc.toFixed(0)}%).
            </p>
          </div>
          {ocultosCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearAcks}
              className="text-xs h-8 text-muted-foreground hover:text-foreground"
            >
              Restaurar {ocultosCount} Alertas Cientes
            </Button>
          )}
        </div>

        {/* Cards de resumo rápido */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-red-500/25 bg-red-500/5 p-3.5">
            <p className="text-[10px] uppercase font-bold text-red-600 dark:text-red-400">
              Críticos Pendentes (80%+)
            </p>
            <p className="text-2xl font-black font-mono text-red-600 dark:text-red-400 mt-1">
              {totalCriticos}
            </p>
          </div>
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5">
            <p className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400">
              Checkpoints (50%+)
            </p>
            <p className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400 mt-1">
              {totalAtencao}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3.5">
            <p className="text-[10px] uppercase font-bold text-muted-foreground">
              Marcados como Ciente
            </p>
            <p className="text-2xl font-black font-mono text-foreground mt-1">{ocultosCount}</p>
          </div>
        </div>

        {/* Barra de filtros */}
        <div className="flex flex-wrap items-center gap-2.5 bg-background/80 p-2.5 rounded-xl border">
          <div className="relative flex-1 min-w-48">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Filtrar por contrato, OS ou consultor..."
              className="h-8 pl-8 text-xs"
            />
          </div>
          <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg border">
            <Button
              size="sm"
              type="button"
              variant={severidade === 'todos' ? 'default' : 'ghost'}
              onClick={() => setSeveridade('todos')}
              className="h-7 text-xs px-2.5"
            >
              Todos
            </Button>
            <Button
              size="sm"
              type="button"
              variant={severidade === 'critico' ? 'destructive' : 'ghost'}
              onClick={() => setSeveridade('critico')}
              className="h-7 text-xs px-2.5"
            >
              Críticos
            </Button>
            <Button
              size="sm"
              type="button"
              variant={severidade === 'atencao' ? 'secondary' : 'ghost'}
              onClick={() => setSeveridade('atencao')}
              className="h-7 text-xs px-2.5"
            >
              Checkpoints
            </Button>
          </div>
          <Button
            type="button"
            variant={mostrarCientes ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setMostrarCientes((prev) => !prev)}
            className="h-8 text-xs gap-1.5"
          >
            {mostrarCientes ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {mostrarCientes ? 'Ocultar Cientes' : 'Mostrar Cientes'}
          </Button>
        </div>
      </div>

      {/* --- SEÇÃO 1: ALERTAS DE VIDA ÚTIL (CONTRATOS E OSs) --- */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 border-b pb-2">
          <span>1. Saúde de Contratos e Demandas (Vida Útil)</span>
          <Badge variant="secondary" className="font-mono">
            {visiveisContratos.length}
          </Badge>
        </h3>

        {visiveisContratos.length === 0 ? (
          <div className="p-8 text-center border border-dashed rounded-2xl bg-card text-muted-foreground text-xs">
            Nenhum alerta de contrato/OS para os filtros selecionados.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {visiveisContratos.map((a) => {
              const isAck = alertasAck[a.alertaId] === a.tipo
              return (
                <div
                  key={a.alertaId}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-4 shadow-xs transition-all ${
                    isAck ? 'opacity-60' : ''
                  } ${
                    a.tipo === 'critico'
                      ? 'bg-red-500/5 border-red-500/20'
                      : 'bg-amber-500/5 border-amber-500/20'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 p-2 rounded-lg shrink-0 ${
                        a.tipo === 'critico'
                          ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span
                        className={`text-sm font-bold block ${
                          a.tipo === 'critico'
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {a.titulo}
                      </span>
                      <p className="text-xs text-muted-foreground font-medium leading-relaxed mt-1">
                        {a.desc}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-3 border-t border-dashed border-border/60">
                    {isAck ? (
                      <Badge variant="outline" className="text-[10px]">
                        Ciente
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-xs h-8 text-muted-foreground hover:bg-muted/50"
                        onClick={() => handleAckAlert(a.alertaId, a.tipo)}
                      >
                        <Check className="w-3.5 h-3.5 mr-1" /> Marcar Ciente
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-8 gap-1.5 border-primary/30 hover:bg-primary/10 text-primary"
                      onClick={() => {
                        if (a.contractId) setDashContratosSelecionados([a.contractId])
                        if (a.osId) setDashOs(a.osId)
                        setMenuAtivo('dash-global')
                      }}
                    >
                      Ver Visão Global
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* --- SEÇÃO 2: ALERTAS DE CONSUMO MENSAL DO CONSULTOR --- */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 border-b pb-2">
          <span>2. Consumo de Alocação da Equipe (Tempo do Ciclo: {avancoCicloPerc.toFixed(0)}%)</span>
          <Badge variant="secondary" className="font-mono">
            {visiveisConsultores.length}
          </Badge>
        </h3>

        {visiveisConsultores.length === 0 ? (
          <div className="p-8 text-center border border-dashed rounded-2xl bg-card text-muted-foreground text-xs">
            Nenhum alerta de consultor para os filtros selecionados.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {visiveisConsultores.map((a) => {
              const isAck = alertasAck[a.alertaId] === a.tipo
              return (
                <div
                  key={a.alertaId}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-4 shadow-xs transition-all ${
                    isAck ? 'opacity-60' : ''
                  } ${
                    a.tipo === 'critico'
                      ? 'bg-red-500/5 border-red-500/20'
                      : 'bg-blue-500/5 border-blue-500/20'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 p-2 rounded-lg shrink-0 ${
                        a.tipo === 'critico'
                          ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                          : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                      }`}
                    >
                      <Activity className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span
                        className={`text-sm font-bold block ${
                          a.tipo === 'critico'
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        {a.titulo}
                      </span>
                      <p className="text-xs text-muted-foreground font-medium leading-relaxed mt-1">
                        {a.desc}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-3 border-t border-dashed border-border/60">
                    {isAck ? (
                      <Badge variant="outline" className="text-[10px]">
                        Ciente
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-xs h-8 text-muted-foreground hover:bg-muted/50"
                        onClick={() => handleAckAlert(a.alertaId, a.tipo)}
                      >
                        <Check className="w-3.5 h-3.5 mr-1" /> Marcar Ciente
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-8 gap-1.5 border-primary/30 hover:bg-primary/10 text-primary"
                      onClick={() => {
                        setAlocMes(dashMes)
                        setAlocAno(dashAno)
                        setMenuAtivo('alocacoes')
                      }}
                    >
                      Ajustar Matriz
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
