// src/hooks/use-presence.ts
// Hook de presença online em tempo real via Supabase Realtime Presence
// (0 bytes gravados no banco!) + registro periódico da última vez online (`last_seen_at`).

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

const PRESENCE_CHANNEL = 'engeprice:presence'

/**
 * Formata a data/hora da última vez que o usuário esteve online no Timesheet.
 */
export function formatLastSeenBR(iso?: string | null): string {
  if (!iso) return 'Nunca acessou'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Nunca acessou'

  const now = new Date()
  const diffMin = Math.floor((now.getTime() - d.getTime()) / 60000)

  if (diffMin < 2) return 'Agora há pouco'
  if (diffMin < 60) return `Há ${diffMin} min`

  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const hoje = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const dia = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

  if (dia === hoje) return `Hoje às ${hora}`
  if (dia === hoje - 86400000) return `Ontem às ${hora}`

  const dataCurta = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  return `${dataCurta} às ${hora}`
}

/**
 * Mantém o usuário atual marcado como online no canal Realtime Presence
 * e atualiza `consultores.last_seen_at` via RPC `touch_last_seen` (quando ativa no Supabase).
 */
export function usePresence(userId: string | null) {
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!userId) {
      setOnlineUserIds(new Set())
      return
    }

    const touchLastSeen = async () => {
      try {
        await supabase.rpc('touch_last_seen')
      } catch {
        // Silencioso caso o SQL da Etapa 5 ainda não tenha sido aplicado no Supabase
      }
    }

    // 1. Atualiza "última vez online" ao entrar, ao voltar para a aba e a cada 2 min
    touchLastSeen()
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        touchLastSeen()
      }
    }, 120000)

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        touchLastSeen()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    // 2. Presença em tempo real (memória do Supabase Realtime — não gasta armazenamento do plano Free)
    const channel = supabase.channel(PRESENCE_CHANNEL, {
      config: { presence: { key: userId } },
    })

    const syncOnline = () => {
      const state = channel.presenceState()
      setOnlineUserIds(new Set(Object.keys(state)))
    }

    channel
      .on('presence', { event: 'sync' }, syncOnline)
      .on('presence', { event: 'join' }, syncOnline)
      .on('presence', { event: 'leave' }, syncOnline)
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ user_id: userId, online_at: new Date().toISOString() })
        }
      })

    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibility)
      supabase.removeChannel(channel)
    }
  }, [userId])

  return { onlineUserIds }
}
