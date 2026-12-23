// src/components/timesheet/FloatingTimesheetPiP.tsx
// Mini-janela flutuante ("Modo Bolinha") do Timesheet Engeprice.
//
// Utiliza a Document Picture-in-Picture API (suportada no Chrome/Edge do Windows,
// sem necessidade de instalar .exe), abrindo um formulário compacto sempre acima
// das outras janelas com: Contrato, Disciplina, Saldos (1,25h), Observações,
// Hoje/Ontem, Início/Fim (15 em 15 min, incluindo 24:00) e Registrar Horas.
//
// Em navegadores sem suporte a Document PiP, faz fallback automático para um
// painel compacto flutuante fixo no canto inferior direito da página.

import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Check, Minimize2, PictureInPicture2, X } from 'lucide-react'
import {
  TIME_SLOTS_END_15,
  TIME_SLOTS_START_15,
  formatHoursBR,
} from '@/lib/format'

export type PiPContractOption = {
  id: string
  code: string
  name: string
}

export type PiPOsOption = {
  id: string
  codigo: string
  descricao?: string
}

type FloatingTimesheetPiPProps = {
  open: boolean
  onClose: () => void
  contracts: PiPContractOption[]
  contractId: string
  onContractChange: (id: string) => void
  isComOs: boolean
  availableOs: PiPOsOption[]
  osId: string
  onOsChange: (id: string) => void
  availableActivities: string[]
  activity: string
  onActivityChange: (act: string) => void
  notes: string
  onNotesChange: (notes: string) => void
  daySelection: 'hoje' | 'ontem'
  onDaySelectionChange: (v: 'hoje' | 'ontem') => void
  startTime: string
  onStartTimeChange: (v: string) => void
  endTime: string
  onEndTimeChange: (v: string) => void
  contractBudgetMs: number
  contractUsedMs: number
  isIlimitado: boolean
  onSubmit: () => void
}

function copyStylesToDocument(targetDoc: Document) {
  Array.from(document.styleSheets).forEach((sheet) => {
    try {
      const rules = Array.from(sheet.cssRules)
        .map((r) => r.cssText)
        .join('\n')
      const style = targetDoc.createElement('style')
      style.textContent = rules
      targetDoc.head.appendChild(style)
    } catch {
      if (sheet.href) {
        const link = targetDoc.createElement('link')
        link.rel = 'stylesheet'
        link.href = sheet.href
        targetDoc.head.appendChild(link)
      }
    }
  })
  targetDoc.documentElement.className = document.documentElement.className
  targetDoc.body.className = 'bg-background text-foreground antialiased overflow-y-auto'
}

export function FloatingTimesheetPiP(props: FloatingTimesheetPiPProps) {
  const { open, onClose } = props
  const [pipContainer, setPipContainer] = useState<HTMLElement | null>(null)
  const [isFallback, setIsFallback] = useState(false)
  const pipWindowRef = useRef<Window | null>(null)

  useEffect(() => {
    if (!open) {
      if (pipWindowRef.current && !pipWindowRef.current.closed) {
        pipWindowRef.current.close()
      }
      pipWindowRef.current = null
      setPipContainer(null)
      setIsFallback(false)
      return
    }

    let cancelled = false
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null
    const docPiP = (window as unknown as {
      documentPictureInPicture?: {
        requestWindow: (opts: { width: number; height: number }) => Promise<Window>
      }
    }).documentPictureInPicture

    if (docPiP && typeof docPiP.requestWindow === 'function') {
      // Se o navegador não abrir a janela PiP em até 600ms (ex.: webview embutido),
      // ativa automaticamente o widget compacto flutuante no canto inferior direito.
      fallbackTimer = setTimeout(() => {
        if (!cancelled && !pipWindowRef.current) {
          setIsFallback(true)
        }
      }, 600)

      docPiP
        .requestWindow({ width: 390, height: 560 })
        .then((win) => {
          if (fallbackTimer) clearTimeout(fallbackTimer)
          if (cancelled || !win) {
            if (win && !win.closed) win.close()
            return
          }
          pipWindowRef.current = win
          win.document.title = 'Timesheet Rápido — Engeprice'
          copyStylesToDocument(win.document)
          const mount = win.document.createElement('div')
          mount.id = 'pip-root'
          win.document.body.appendChild(mount)
          win.addEventListener('pagehide', () => {
            pipWindowRef.current = null
            setPipContainer(null)
            onClose()
          })
          setPipContainer(mount)
          setIsFallback(false)
        })
        .catch(() => {
          if (fallbackTimer) clearTimeout(fallbackTimer)
          if (!cancelled) {
            setIsFallback(true)
          }
        })
    } else {
      setIsFallback(true)
    }

    return () => {
      cancelled = true
      if (fallbackTimer) clearTimeout(fallbackTimer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  if (!open) return null

  const saldoLivreH = (props.contractBudgetMs - props.contractUsedMs) / 3600000
  const canSubmit =
    props.notes.trim().length > 0 &&
    props.contractId !== '' &&
    props.contracts.length > 0 &&
    (!props.isComOs || props.osId !== '')

  const compactForm = (
    <div className="p-4 space-y-3 bg-card text-card-foreground min-h-full">
      <div className="flex items-center justify-between border-b border-border pb-2">
        <div className="flex items-center gap-2">
          <PictureInPicture2 className="w-4 h-4 text-primary" />
          <span className="text-xs font-bold tracking-tight">Timesheet Rápido</span>
        </div>
        <div className="flex items-center gap-2">
          {!props.isIlimitado && props.contractBudgetMs > 0 && (
            <span
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                saldoLivreH < 0
                  ? 'border-red-500/40 bg-red-500/10 text-red-500'
                  : 'border-primary/40 bg-primary/10 text-primary'
              }`}
              title="Saldo livre no contrato/OS"
            >
              Saldo: {formatHoursBR(saldoLivreH)}
            </span>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={onClose}
            title="Fechar mini-janela"
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Contrato */}
      <div className="space-y-1">
        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
          Contrato / Cliente
        </Label>
        <select
          value={props.contractId}
          onChange={(e) => props.onContractChange(e.target.value)}
          className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {props.contracts.length === 0 ? (
            <option value="">Sem contratos disponíveis</option>
          ) : (
            props.contracts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))
          )}
        </select>
      </div>

      {/* OS (se aplicável) */}
      {props.isComOs && (
        <div className="space-y-1">
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Ordem de Serviço (OS)
          </Label>
          <select
            value={props.osId}
            onChange={(e) => props.onOsChange(e.target.value)}
            className="w-full h-9 rounded-md border border-amber-500/40 bg-background px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">Selecione a OS...</option>
            {props.availableOs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.codigo} {o.descricao ? `- ${o.descricao}` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Disciplina */}
      <div className="space-y-1">
        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
          Disciplina / Escopo
        </Label>
        <select
          value={props.activity}
          onChange={(e) => props.onActivityChange(e.target.value)}
          className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {props.availableActivities.map((act) => (
            <option key={act} value={act}>
              {act}
            </option>
          ))}
        </select>
      </div>

      {/* Observações */}
      <div className="space-y-1">
        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
          Observações <span className="text-red-500">*obrigatório</span>
        </Label>
        <Textarea
          value={props.notes}
          onChange={(e) => props.onNotesChange(e.target.value)}
          placeholder="Descreva a atividade realizada..."
          rows={2}
          className="text-xs resize-none bg-background"
        />
      </div>

      {/* Hoje / Ontem + Horários 15 em 15 com 24:00 */}
      <div className="flex items-center gap-4 pt-1">
        <label className="flex items-center gap-1.5 text-xs cursor-pointer">
          <input
            type="radio"
            name="pip-day"
            checked={props.daySelection === 'hoje'}
            onChange={() => props.onDaySelectionChange('hoje')}
          />
          Hoje
        </label>
        <label className="flex items-center gap-1.5 text-xs cursor-pointer">
          <input
            type="radio"
            name="pip-day"
            checked={props.daySelection === 'ontem'}
            onChange={() => props.onDaySelectionChange('ontem')}
          />
          Ontem
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Início
          </Label>
          <select
            value={props.startTime}
            onChange={(e) => props.onStartTimeChange(e.target.value)}
            className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs font-mono"
          >
            {TIME_SLOTS_START_15.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Fim
          </Label>
          <select
            value={props.endTime}
            onChange={(e) => props.onEndTimeChange(e.target.value)}
            className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs font-mono"
          >
            {TIME_SLOTS_END_15.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Button
        type="button"
        onClick={props.onSubmit}
        disabled={!canSubmit}
        className="w-full h-10 bg-primary text-primary-foreground text-xs font-bold"
      >
        <Check className="w-4 h-4 mr-1.5" /> Registrar Horas
      </Button>
    </div>
  )

  if (pipContainer) {
    return createPortal(compactForm, pipContainer)
  }

  if (isFallback) {
    return (
      <div className="fixed bottom-4 right-4 z-50 w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-primary/30 shadow-2xl overflow-hidden bg-card">
        <div className="bg-primary/10 px-3 py-1.5 flex items-center gap-1.5 text-[10px] text-primary border-b border-primary/20">
          <Minimize2 className="w-3 h-3" />
          <span>Modo compacto (PiP nativo indisponível neste navegador)</span>
        </div>
        {compactForm}
      </div>
    )
  }

  return null
}
