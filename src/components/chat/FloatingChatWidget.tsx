// src/components/chat/FloatingChatWidget.tsx
// Chat flutuante leve (1-a-1, apenas texto <= 500 chars) + Presença Online.
//
// Regras de acesso:
// - ADMINS: veem o botão flutuante sempre, lista de toda a equipe com indicador
//   de quem está Online agora (verde) e "Última vez online", podendo iniciar
//   conversa privada com qualquer usuário.
// - CONSULTORES: NÃO veem lista de equipe nem status online. O botão só aparece
//   se um Admin já tiver enviado mensagem, permitindo apenas responder de volta.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { usePerfil } from '@/hooks/use-perfil'
import { formatLastSeenBR, usePresence } from '@/hooks/use-presence'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  ArrowLeft,
  Bug,
  Clock,
  MessageCircle,
  Send,
  Trash2,
  X,
  AlertCircle,
} from 'lucide-react'

type ChatUser = {
  id: string
  nome: string
  avatar_url?: string | null
  perfil?: string | null
  last_seen_at?: string | null
}

type ChatMessage = {
  id: string
  sender_id: string
  recipient_id: string
  content: string
  read_at: string | null
  created_at: string
}

export default function FloatingChatWidget() {
  const { isAdmin, isAuthenticated } = usePerfil()
  const [userId, setUserId] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [activePeerId, setActivePeerId] = useState<string | null>(null)
  const [users, setUsers] = useState<ChatUser[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [schemaPending, setSchemaPending] = useState(false)
  const [hasLastSeenCol, setHasLastSeenCol] = useState(true)
  const scrollEndRef = useRef<HTMLDivElement | null>(null)

  const { onlineUserIds } = usePresence(isAuthenticated ? userId : null)

  // Descobre o ID do usuário autenticado
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUserId(user?.id ?? null)
    })
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_ev, session) => {
      setUserId(session?.user?.id ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  // Carrega lista de usuários (tenta incluir last_seen_at; faz fallback se o SQL ainda não rodou)
  const carregarUsuarios = useCallback(async () => {
    if (!userId) return
    const res = await supabase
      .from('consultores')
      .select('id, nome, avatar_url, perfil, last_seen_at')
      .eq('status_ativo', true)
      .order('nome')

    if (!res.error && res.data) {
      setHasLastSeenCol(true)
      setUsers(res.data)
      return
    }

    // Fallback seguro antes de o usuário rodar o SQL da Etapa 5
    const fallback = await supabase
      .from('consultores')
      .select('id, nome, avatar_url, perfil')
      .eq('status_ativo', true)
      .order('nome')

    setHasLastSeenCol(false)
    if (!fallback.error && fallback.data) {
      setUsers(fallback.data)
    }
  }, [userId])

  // Carrega histórico recente de mensagens (últimas 100 para manter leve no plano Free)
  const carregarMensagens = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase
      .from('chat_messages')
      .select('id, sender_id, recipient_id, content, read_at, created_at')
      .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) {
      // Tabela ainda não criada no Supabase
      setSchemaPending(true)
      return
    }
    setSchemaPending(false)
    setMessages((data || []).reverse())
  }, [userId])

  useEffect(() => {
    if (!userId || !isAuthenticated) return
    carregarUsuarios()
    carregarMensagens()
  }, [userId, isAuthenticated, carregarUsuarios, carregarMensagens])

  // Atualiza last_seen_at periodicamente enquanto o Admin está com o chat aberto
  useEffect(() => {
    if (!isOpen || !isAdmin) return
    carregarUsuarios()
    const timer = setInterval(carregarUsuarios, 60000)
    return () => clearInterval(timer)
  }, [isOpen, isAdmin, carregarUsuarios])

  // Escuta novas mensagens e confirmações de leitura em tempo real
  useEffect(() => {
    if (!userId || !isAuthenticated || schemaPending) return

    const channel = supabase
      .channel(`engeprice:chat:${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const msg = payload.new as ChatMessage
          if (msg.sender_id !== userId && msg.recipient_id !== userId) return
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]))
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const msg = payload.new as ChatMessage
          setMessages((prev) => prev.map((m) => (m.id === msg.id ? msg : m)))
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, isAuthenticated, schemaPending])

  // Rola para a última mensagem ao abrir ou receber mensagem
  useEffect(() => {
    if (isOpen && activePeerId) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isOpen, activePeerId])

  // Marca automaticamente como lidas as mensagens recebidas da conversa aberta
  useEffect(() => {
    if (!isOpen || !activePeerId || !userId || schemaPending) return
    const unreadIds = messages
      .filter((m) => m.sender_id === activePeerId && m.recipient_id === userId && !m.read_at)
      .map((m) => m.id)

    if (unreadIds.length === 0) return
    const nowIso = new Date().toISOString()
    setMessages((prev) =>
      prev.map((m) => (unreadIds.includes(m.id) ? { ...m, read_at: nowIso } : m)),
    )
    supabase.from('chat_messages').update({ read_at: nowIso }).in('id', unreadIds).then(() => {})
  }, [isOpen, activePeerId, userId, messages, schemaPending])

  const unreadByPeer = useMemo(() => {
    const map: Record<string, number> = {}
    if (!userId) return map
    messages.forEach((m) => {
      if (m.recipient_id === userId && !m.read_at) {
        map[m.sender_id] = (map[m.sender_id] || 0) + 1
      }
    })
    return map
  }, [messages, userId])

  const totalUnread = useMemo(
    () => Object.values(unreadByPeer).reduce((a, b) => a + b, 0),
    [unreadByPeer],
  )

  // Identifica se o Admin possui mensagens de auto-teste / bug report enviadas para si mesmo
  const hasSelfTestMessages = useMemo(() => {
    if (!userId || !isAdmin) return false
    return messages.some((m) => m.sender_id === userId && m.recipient_id === userId)
  }, [messages, userId, isAdmin])

  // Para Admin: todos os outros usuários ativos (online primeiro, depois última vez online)
  // + entrada especial no topo se houver mensagens de auto-teste / Bug Report próprio
  // Para Consultor: APENAS os Admins que já enviaram mensagem para ele
  const peersList = useMemo(() => {
    if (!userId) return []
    const others = users.filter((u) => u.id !== userId)
    if (isAdmin) {
      const sorted = [...others].sort((a, b) => {
        const aOn = onlineUserIds.has(a.id) ? 1 : 0
        const bOn = onlineUserIds.has(b.id) ? 1 : 0
        if (aOn !== bOn) return bOn - aOn
        const aUn = unreadByPeer[a.id] || 0
        const bUn = unreadByPeer[b.id] || 0
        if (aUn !== bUn) return bUn - aUn
        const aSeen = a.last_seen_at ? new Date(a.last_seen_at).getTime() : 0
        const bSeen = b.last_seen_at ? new Date(b.last_seen_at).getTime() : 0
        if (aSeen !== bSeen) return bSeen - aSeen
        return a.nome.localeCompare(b.nome)
      })
      if (hasSelfTestMessages) {
        const selfEntry: ChatUser = {
          id: userId,
          nome: 'Bug Reports / Teste (Você)',
          perfil: 'admin',
          last_seen_at: new Date().toISOString(),
        }
        return [selfEntry, ...sorted]
      }
      return sorted
    }
    const adminSenderIds = new Set(
      messages.filter((m) => m.recipient_id === userId).map((m) => m.sender_id),
    )
    return others.filter((u) => adminSenderIds.has(u.id))
  }, [users, userId, isAdmin, onlineUserIds, unreadByPeer, messages, hasSelfTestMessages])

  const onlineOthersCount = useMemo(
    () => users.filter((u) => u.id !== userId && onlineUserIds.has(u.id)).length,
    [users, userId, onlineUserIds],
  )

  const activeConversation = useMemo(() => {
    if (!userId || !activePeerId) return []
    return messages.filter(
      (m) =>
        (m.sender_id === userId && m.recipient_id === activePeerId) ||
        (m.sender_id === activePeerId && m.recipient_id === userId),
    )
  }, [messages, userId, activePeerId])

  const activePeer = useMemo(() => {
    if (!activePeerId) return null
    if (activePeerId === userId && isAdmin) {
      return {
        id: userId,
        nome: 'Bug Reports / Teste (Você)',
        perfil: 'admin',
        last_seen_at: new Date().toISOString(),
      } as ChatUser
    }
    return users.find((u) => u.id === activePeerId) || null
  }, [users, activePeerId, userId, isAdmin])

  const handleClearSelfTest = async () => {
    if (!userId || !isAdmin || activePeerId !== userId) return
    const { error } = await supabase
      .from('chat_messages')
      .delete()
      .eq('sender_id', userId)
      .eq('recipient_id', userId)

    if (!error) {
      setMessages((prev) => prev.filter((m) => !(m.sender_id === userId && m.recipient_id === userId)))
      setActivePeerId(null)
    }
  }

  const handleSend = async () => {
    const clean = draft.trim()
    if (!clean || !userId || !activePeerId || sending || schemaPending) return
    setSending(true)
    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        sender_id: userId,
        recipient_id: activePeerId,
        content: clean.slice(0, 500),
      })
      .select('id, sender_id, recipient_id, content, read_at, created_at')
      .single()

    setSending(false)
    if (error) return
    setDraft('')
    if (data) {
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]))
    }
  }

  // Consultor só vê o botão se já recebeu pelo menos 1 mensagem de um Admin
  if (!isAuthenticated || !userId) return null
  if (!isAdmin && peersList.length === 0) return null

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {isOpen && (
        <div className="w-80 sm:w-96 h-[470px] max-h-[75vh] rounded-2xl border bg-card text-card-foreground shadow-2xl flex flex-col overflow-hidden animate-in fade-in-50 slide-in-from-bottom-4">
          {/* Cabeçalho */}
          <div className="px-4 py-3 border-b bg-primary/5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              {activePeerId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={() => setActivePeerId(null)}
                  title="Voltar"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              )}
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate">
                  {activePeer ? activePeer.nome : isAdmin ? 'Equipe — Presença & Chat' : 'Mensagens'}
                </h3>
                {activePeer && isAdmin ? (
                  <p className="text-[10px] text-muted-foreground truncate">
                    {activePeer.id === userId
                      ? 'Canal de auto-teste local'
                      : onlineUserIds.has(activePeer.id)
                      ? 'Online agora'
                      : `Visto: ${formatLastSeenBR(activePeer.last_seen_at)}`}
                  </p>
                ) : isAdmin ? (
                  <p className="text-[10px] text-muted-foreground">
                    {onlineOthersCount} online agora
                  </p>
                ) : null}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {isAdmin && activePeerId === userId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"
                  onClick={handleClearSelfTest}
                  title="Limpar mensagens de teste"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                onClick={() => setIsOpen(false)}
                title="Fechar chat"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Aviso amigável antes de o usuário executar o SQL no Supabase */}
          {(schemaPending || (isAdmin && !hasLastSeenCol)) && (
            <div className="px-3 py-2 bg-amber-500/10 border-b border-amber-500/25 text-[11px] text-amber-700 dark:text-amber-300 flex items-start gap-2 shrink-0">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {schemaPending
                  ? 'Execute o SQL da Etapa 5 no Supabase para ativar o envio de mensagens.'
                  : 'Execute o SQL da Etapa 5 para ativar o histórico de última vez online.'}
              </span>
            </div>
          )}

          {/* Conteúdo: Lista de Contatos ou Conversa 1-a-1 */}
          {!activePeerId ? (
            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin divide-y divide-border/50">
              {peersList.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Nenhum usuário disponível no momento.
                </div>
              ) : (
                peersList.map((u) => {
                  const isSelf = u.id === userId
                  const isOn = isSelf || onlineUserIds.has(u.id)
                  const unread = unreadByPeer[u.id] || 0
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setActivePeerId(u.id)}
                      className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-muted/50 transition-colors text-left ${isSelf ? 'bg-amber-500/5' : ''}`}
                    >
                      <div className="relative shrink-0">
                        {isSelf ? (
                          <div className="w-9 h-9 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/30">
                            <Bug className="w-4 h-4" />
                          </div>
                        ) : u.avatar_url ? (
                          <img
                            src={u.avatar_url}
                            alt={u.nome}
                            className="w-9 h-9 rounded-full object-cover border border-border"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-bold">
                            {u.nome.substring(0, 2).toUpperCase()}
                          </div>
                        )}
                        {isAdmin && (
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card ${
                              isOn ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-600'
                            }`}
                            title={isOn ? 'Online agora' : 'Offline'}
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold truncate">{u.nome}</span>
                          {unread > 0 && (
                            <Badge className="bg-red-500 text-white px-1.5 py-0 text-[10px] font-mono">
                              {unread}
                            </Badge>
                          )}
                        </div>
                        {isAdmin && (
                          <p
                            className={`text-[10px] flex items-center gap-1 mt-0.5 truncate ${
                              isOn
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-muted-foreground'
                            }`}
                          >
                            {isOn ? (
                              'Online agora'
                            ) : (
                              <>
                                <Clock className="w-2.5 h-2.5 shrink-0" />
                                <span className="truncate">
                                  {formatLastSeenBR(u.last_seen_at)}
                                </span>
                              </>
                            )}
                          </p>
                        )}
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          ) : (
            <>
              <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin p-3 space-y-2 bg-muted/10">
                {activeConversation.length === 0 ? (
                  <p className="text-center text-[11px] text-muted-foreground py-8">
                    Nenhuma mensagem ainda. Envie a primeira mensagem abaixo!
                  </p>
                ) : (
                  activeConversation.map((m) => {
                    const isMine = m.sender_id === userId
                    const isBugReport = m.content.startsWith('🐛 [BUG REPORT]')
                    const displayContent = isBugReport
                      ? m.content.replace(/^🐛 \[BUG REPORT\]\s*/, '')
                      : m.content
                    const hora = new Date(m.created_at).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs leading-relaxed break-words shadow-xs ${
                            isBugReport
                              ? 'bg-amber-500/15 border border-amber-500/40 text-foreground rounded-bl-sm'
                              : isMine
                              ? 'bg-primary text-primary-foreground rounded-br-sm'
                              : 'bg-card border text-foreground rounded-bl-sm'
                          }`}
                        >
                          {isBugReport && (
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">
                              <Bug className="w-3 h-3" /> Bug Report
                            </span>
                          )}
                          <span className="block whitespace-pre-wrap">{displayContent}</span>
                        </div>
                        <span className="text-[9px] text-muted-foreground mt-0.5 px-1 font-mono">
                          {hora}
                        </span>
                      </div>
                    )
                  })
                )}
                <div ref={scrollEndRef} />
              </div>

              <div className="p-2.5 border-t bg-card flex items-center gap-2 shrink-0">
                <Input
                  value={draft}
                  maxLength={500}
                  disabled={schemaPending || sending}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleSend()
                    }
                  }}
                  placeholder={schemaPending ? 'Aguardando SQL...' : 'Digite sua mensagem...'}
                  className="h-9 text-xs"
                />
                <Button
                  type="button"
                  size="icon"
                  disabled={!draft.trim() || sending || schemaPending}
                  onClick={handleSend}
                  className="h-9 w-9 shrink-0"
                  title="Enviar mensagem"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Botão flutuante no canto inferior direito */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title={isAdmin ? 'Presença & Chat da Equipe' : 'Mensagens'}
        className="relative h-12 w-12 rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-105 transition-transform flex items-center justify-center border border-primary/30 cursor-pointer"
      >
        {isOpen ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
        {isAdmin && !isOpen && onlineOthersCount > 0 && (
          <span
            className="absolute -top-1 -left-1 min-w-5 h-5 px-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-background"
            title={`${onlineOthersCount} online`}
          >
            {onlineOthersCount}
          </span>
        )}
        {!isOpen && totalUnread > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-background"
            title={`${totalUnread} não lida(s)`}
          >
            {totalUnread}
          </span>
        )}
      </button>
    </div>
  )
}
