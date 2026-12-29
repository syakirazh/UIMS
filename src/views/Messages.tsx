'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { MessageSquare, Search, Send, X } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { usePageTitle } from '@/lib/usePageTitle'
import { useLanguage } from '@/lib/translations'
import { useToast } from '@/components/ui/Toast'
import { USE_SERVER } from '@/lib/runtimeMode'
import {
  getMessages,
  markChatRead,
  sendChatMessage,
  sendTypingStatus,
  type ChatContact,
  type ChatMessage,
  type ChatThread,
} from '@/lib/api'
import { Avatar, SkillTag } from '@/components/ui/Primitives'
import { Modal } from '@/components/ui/Modal'
import { ROLES } from '../../shared/constants'

function formatTime(iso: string) {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return ''
  return date.toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' })
}

function formatThreadTime(iso: string | null) {
  if (!iso) return ''
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return ''
  const now = new Date()
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  if (sameDay) return formatTime(iso)
  return date.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })
}

export default function Messages() {
  usePageTitle('Messages')
  const { currentUser, role, data, lastRealtimeEvent } = useApp()
  const toast = useToast()
  const { translate, language } = useLanguage()

  const isAdmin = role === ROLES.ADMIN
  const isStaff = role === ROLES.STAFF
  const isStudent = role === ROLES.STUDENT
  const hasInbox = isAdmin || isStaff
  const searchParams = useSearchParams()
  const requestedStudentParam = searchParams?.get('student') || ''

  const [coordinatorName, setCoordinatorName] = useState('Madam Hanis')
  const [coordinatorOnline, setCoordinatorOnline] = useState(false)
  const [contacts, setContacts] = useState<ChatContact[]>([])
  const [selectedPeerId, setSelectedPeerId] = useState('')
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [allThreads, setAllThreads] = useState<ChatThread[]>([])
  const [threadSearch, setThreadSearch] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(USE_SERVER)
  const [sending, setSending] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [peerTyping, setPeerTyping] = useState(false)
  const [scrollEdges, setScrollEdges] = useState({ top: false, bottom: false })
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const typingTimerRef = useRef<number | null>(null)
  const peerTypingTimerRef = useRef<number | null>(null)
  const isTypingRef = useRef(false)

  const updateScrollEdges = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const top = el.scrollTop > 4
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight > 4
    setScrollEdges((prev) => (prev.top === top && prev.bottom === bottom ? prev : { top, bottom }))
  }, [])

  const load = useCallback(async (opts?: { studentId?: string; peerId?: string }) => {
    if (!USE_SERVER) {
      setLoading(false)
      return
    }
    const targetStudentId = hasInbox ? (opts?.studentId ?? (selectedStudentId || requestedStudentParam)) : undefined
    const targetPeerId = isStudent ? (opts?.peerId ?? selectedPeerId) : undefined
    const res = await getMessages({
      studentUserId: targetStudentId || undefined,
      peerUserId: targetPeerId || undefined,
    })
    setLoading(false)
    if (!res.ok) return
    if (res.coordinator?.name) setCoordinatorName(res.coordinator.name)
    setCoordinatorOnline(Boolean(res.coordinator?.online))
    setContacts(res.contacts || [])
    if (isStudent && !opts?.peerId && res.selectedPeerId) {
      setSelectedPeerId(res.selectedPeerId)
    }
    setAllThreads(res.threads)
    const activeThreads = res.threads.filter(
      (t) => Boolean(t.last_message) || (requestedStudentParam && t.student_user_id === requestedStudentParam),
    )
    setThreads(activeThreads)
    if (hasInbox && !opts?.studentId) {
      const preferred = requestedStudentParam
        ? activeThreads.find((t) => t.student_user_id === requestedStudentParam)?.student_user_id
        : activeThreads[0]?.student_user_id
      setSelectedStudentId(preferred || '')
    }
    const effectiveStudentId = opts?.studentId || (requestedStudentParam
      ? activeThreads.find((t) => t.student_user_id === requestedStudentParam)?.student_user_id
      : activeThreads[0]?.student_user_id) || ''
    setMessages(hasInbox && !effectiveStudentId ? [] : res.messages)
    if (hasInbox && effectiveStudentId) {
      void markChatRead({ studentUserId: effectiveStudentId, peerUserId: currentUser?.user_id })
    } else if (isStudent && (res.selectedPeerId || targetPeerId)) {
      void markChatRead({ peerUserId: res.selectedPeerId || targetPeerId })
    }
  }, [hasInbox, isStudent, selectedStudentId, selectedPeerId, requestedStudentParam, currentUser?.user_id])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (lastRealtimeEvent?.link === '/app/messages') {
      void load({
        studentId: hasInbox ? selectedStudentId : undefined,
        peerId: isStudent ? selectedPeerId : undefined,
      })
    }
  }, [lastRealtimeEvent, hasInbox, isStudent, selectedStudentId, selectedPeerId, load])

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
    updateScrollEdges()
  }, [messages.length, peerTyping, updateScrollEdges])

  useEffect(() => {
    const handleTyping = (event: Event) => {
      const detail = (event as CustomEvent)?.detail
      if (!detail || detail.fromUserId === currentUser?.user_id) return
      const matches = hasInbox
        ? detail.studentUserId === selectedStudentId
        : detail.fromUserId === selectedPeerId || (!selectedPeerId && detail.studentUserId === currentUser?.user_id)
      if (!matches) return
      setPeerTyping(Boolean(detail.typing))
      if (peerTypingTimerRef.current) window.clearTimeout(peerTypingTimerRef.current)
      if (detail.typing) {
        peerTypingTimerRef.current = window.setTimeout(() => setPeerTyping(false), 3500)
      }
    }
    window.addEventListener('uims:typing', handleTyping)
    return () => {
      window.removeEventListener('uims:typing', handleTyping)
      if (peerTypingTimerRef.current) window.clearTimeout(peerTypingTimerRef.current)
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current)
    }
  }, [currentUser?.user_id, hasInbox, selectedStudentId, selectedPeerId])

  const emitTyping = (typing: boolean) => {
    if (!USE_SERVER || isTypingRef.current === typing) return
    isTypingRef.current = typing
    void sendTypingStatus(hasInbox
      ? { typing, studentUserId: selectedStudentId }
      : { typing, peerUserId: selectedPeerId || undefined })
  }

  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = '32px'
    if (draft.trim()) {
      const next = Math.min(el.scrollHeight, 108)
      el.style.height = `${next}px`
      el.style.overflowY = el.scrollHeight > 108 ? 'auto' : 'hidden'
    } else {
      el.style.overflowY = 'hidden'
    }
  }, [draft])

  const handleSelectThread = (studentUserId: string) => {
    setSelectedStudentId(studentUserId)
    setThreadSearch('')
    setThreads((prev) => {
      const exists = prev.some((t) => t.student_user_id === studentUserId)
      const nextList = exists
        ? prev.map((t) => (t.student_user_id === studentUserId ? { ...t, unread_count: 0 } : t))
        : [
            ...(allThreads.filter((t) => t.student_user_id === studentUserId).map((t) => ({ ...t, unread_count: 0 }))),
            ...prev,
          ]
      return nextList
    })
    void load({ studentId: studentUserId })
  }

  const handleSelectContact = (peerUserId: string) => {
    setSelectedPeerId(peerUserId)
    void load({ peerId: peerUserId })
  }

  const submitMessage = async (textOverride?: string) => {
    const body = (textOverride ?? draft).trim()
    if (!body || sending || (hasInbox && !selectedStudentId)) return
    if (!USE_SERVER) {
      setMessages((prev) => [
        ...prev,
        {
          message_id: `demo-${Date.now()}`,
          student_user_id: currentUser?.user_id || '',
          sender_user_id: currentUser?.user_id || '',
          sender_name: currentUser?.name || 'You',
          sender_role: role,
          body,
          read_at: null,
          created_at: new Date().toISOString(),
        },
      ])
      setDraft('')
      return
    }
    setSending(true)
    emitTyping(false)
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current)
    const res = await sendChatMessage(body, hasInbox
      ? { studentUserId: selectedStudentId }
      : { peerUserId: selectedPeerId || undefined })
    setSending(false)
    if (!res.result?.ok) {
      toast(res.result?.error || 'Could not send message.', 'error')
      return
    }
    setDraft('')
    setMessages((prev) => [...prev, res.message])
    if (hasInbox) {
      setThreads((prev) =>
        prev.map((t) =>
          t.student_user_id === selectedStudentId
            ? { ...t, last_message: body, last_message_at: res.message.created_at }
            : t,
        ),
      )
    }
    inputRef.current?.focus()
  }

  const searchQuery = threadSearch.trim().toLowerCase()
  const displayedThreads = searchQuery
    ? allThreads.filter((t) =>
        `${t.name} ${t.matrix_no} ${t.course}`.toLowerCase().includes(searchQuery),
      )
    : threads

  const activeThread = hasInbox
    ? allThreads.find((t) => t.student_user_id === selectedStudentId) || threads.find((t) => t.student_user_id === selectedStudentId) || null
    : null
  const activeContact = isStudent
    ? contacts.find((c) => c.user_id === selectedPeerId) || contacts[0] || null
    : null
  const activeStudentRecord = hasInbox && activeThread
    ? (data?.students || []).find((s: any) => s.user_id === activeThread.student_user_id) || null
    : null
  const activeStudentUser = hasInbox && activeThread
    ? (data?.users || []).find((u: any) => u.user_id === activeThread.student_user_id) || null
    : null
  const headerName = hasInbox ? (activeThread?.name || 'Select a student') : (activeContact?.name || coordinatorName)
  const headerOnline = hasInbox ? Boolean(activeThread?.online) : Boolean(activeContact?.online ?? coordinatorOnline)
  const headerRoleLabel = activeContact?.role === ROLES.STAFF
    ? (language === 'bm' ? 'Penyelia Akademik' : 'Academic Supervisor')
    : (language === 'bm' ? 'Penyelaras Latihan Industri' : 'Industrial Training Coordinator')
  const headerSubPrimary = hasInbox
    ? (activeThread ? activeThread.course : (isStaff ? 'Your supervised students' : 'Student conversations'))
    : headerRoleLabel

  const quickPrompts = language === 'bm'
    ? ['Bila tarikh akhir hantar resume?', 'Boleh semak status permohonan saya?']
    : ['When is the resume submission deadline?', 'Can you check my application status?']

  const canSend = draft.trim().length > 0 && !sending && !(hasInbox && !selectedStudentId)

  return (
    <div className="flex h-[calc(100svh-7.5rem)] min-h-[460px] flex-col gap-3 lg:h-[calc(100svh-3.5rem)]">
      <div className="shrink-0">
        <h1 className="font-display text-lg font-bold tracking-tight text-ink sm:text-xl">
          {translate('messages.title')}
        </h1>
        <p className="mt-0.5 text-xs text-muted">
          {hasInbox
            ? translate('messages.subtitleAdmin')
            : translate('messages.subtitleStudent').replace('{name}', headerName)}
        </p>
      </div>

      <div className={`grid min-h-0 flex-1 overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] ${hasInbox ? 'lg:grid-cols-12' : ''}`}>
        {hasInbox && (
          <aside className="flex min-h-0 flex-col overflow-hidden border-b border-line lg:col-span-4 lg:border-b-0 lg:border-r">
            <div className="shrink-0 space-y-2 border-b border-line/70 px-3.5 py-2.5">
              <p className="px-0.5 text-xs font-semibold text-ink">{translate('messages.students')}</p>
              <div className="relative">
                <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={threadSearch}
                  onChange={(e) => setThreadSearch(e.target.value)}
                  placeholder={language === 'bm' ? 'Cari nama atau no. matrik...' : 'Search name or matrix no...'}
                  aria-label="Search conversations"
                  className="input h-8 py-0 pl-8 pr-7 text-xs"
                />
                {threadSearch && (
                  <button
                    type="button"
                    onClick={() => setThreadSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-ink cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
            <div className="flex-1 divide-y divide-line/50 overflow-y-auto">
              {displayedThreads.length === 0 ? (
                <p className="p-4 text-xs text-muted">
                  {searchQuery
                    ? (language === 'bm' ? 'Tiada padanan dijumpai.' : 'No matching users found.')
                    : (language === 'bm'
                        ? 'Tiada perbualan aktif lagi. Cari nama atau no. matrik di atas.'
                        : 'No active chats yet. Search a name or matrix number above.')}
                </p>
              ) : (
                displayedThreads.map((thread) => {
                  const active = thread.student_user_id === selectedStudentId
                  return (
                    <button
                      key={thread.student_user_id}
                      type="button"
                      onClick={() => handleSelectThread(thread.student_user_id)}
                      className={`flex w-full items-center gap-2.5 px-4 py-3 text-left transition-colors cursor-pointer ${active ? 'bg-brand-50' : 'hover:bg-canvas'
                        }`}
                    >
                      <div className="relative shrink-0">
                        <div className={thread.online ? 'rounded-full p-[1.5px] ring-2 ring-gold-500/80' : ''}>
                          <Avatar name={thread.name} size={32} />
                        </div>
                        <span
                          aria-hidden="true"
                          className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface ${thread.online ? 'bg-emerald-500' : 'bg-slate-300'
                            }`}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className={`truncate text-xs text-ink ${thread.unread_count > 0 ? 'font-bold' : 'font-semibold'}`}>
                            {thread.name}
                          </p>
                          {thread.last_message_at && (
                            <span className={`shrink-0 text-[10px] tabular-nums ${thread.unread_count > 0 ? 'font-semibold text-ink' : 'text-muted'}`}>
                              {formatThreadTime(thread.last_message_at)}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          <p className={`truncate text-[11px] ${thread.unread_count > 0 ? 'font-medium text-ink/85' : 'text-muted'}`}>
                            {thread.last_message || (language === 'bm' ? 'Tiada mesej lagi' : 'No messages yet')}
                          </p>
                          {thread.unread_count > 0 && (
                            <span
                              aria-label={`${thread.unread_count} unread`}
                              className="h-2 w-2 shrink-0 rounded-full bg-red-500"
                            />
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })
              )}
              {peerTyping && (
                <div className="flex justify-start">
                  <div
                    aria-label="Typing"
                    className="inline-flex items-center gap-1 rounded-2xl rounded-bl-sm border border-line bg-canvas px-3.5 py-3"
                  >
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted/70 [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted/70 [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted/70" />
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        <section className={`flex min-h-0 flex-col ${hasInbox ? 'lg:col-span-8' : ''}`}>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line/70 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              {hasInbox && activeThread ? (
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  title={language === 'bm' ? 'Lihat profil pelajar' : 'View student profile'}
                  aria-label={language === 'bm' ? 'Lihat profil pelajar' : 'View student profile'}
                  className="relative shrink-0 rounded-full transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <div className={headerOnline ? 'rounded-full p-[1.5px] ring-2 ring-gold-500/80' : ''}>
                    <Avatar name={headerName} size={34} />
                  </div>
                  <span
                    aria-hidden="true"
                    className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface ${
                      headerOnline ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                  />
                </button>
              ) : (
                <div className="relative shrink-0">
                  <div className={headerOnline ? 'rounded-full p-[1.5px] ring-2 ring-gold-500/80' : ''}>
                    <Avatar name={headerName} size={34} />
                  </div>
                  <span
                    aria-hidden="true"
                    className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface ${
                      headerOnline ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                  />
                </div>
              )}
              <div className="min-w-0 leading-[1.2]">
                <p className="flex items-baseline gap-1.5 truncate">
                  <span className="truncate text-sm font-semibold text-ink">{headerName}</span>
                  {hasInbox && activeThread?.matrix_no && (
                    <span className="shrink-0 text-[11px] font-normal tabular-nums text-muted">
                      ({activeThread.matrix_no})
                    </span>
                  )}
                </p>
                <p className="-mt-0.5 truncate text-[11px] text-muted">{headerSubPrimary}</p>
              </div>
            </div>

              {isStudent && contacts.length > 1 && (
                <div className="inline-flex shrink-0 rounded-lg border border-line bg-canvas p-0.5">
                  {contacts.map((contact) => {
                    const active = contact.user_id === selectedPeerId
                    const label = contact.role === ROLES.STAFF
                      ? (language === 'bm' ? 'Penyelia' : 'Supervisor')
                      : (language === 'bm' ? 'Koordinator' : 'Coordinator')
                    return (
                      <button
                        key={contact.user_id}
                        type="button"
                        onClick={() => handleSelectContact(contact.user_id)}
                        className={`h-7 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer ${active ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                          }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-6 bg-gradient-to-b from-surface to-transparent transition-opacity duration-200 ${scrollEdges.top ? 'opacity-100' : 'opacity-0'
                  }`}
              />
              <div
                ref={scrollRef}
                onScroll={updateScrollEdges}
                className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4"
              >
                {loading ? (
                  <p className="py-6 text-center text-xs text-muted">Loading conversation...</p>
                ) : messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-canvas text-muted">
                      <MessageSquare size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-ink">{translate('messages.empty')}</p>
                      <p className="mt-0.5 text-xs text-muted">{translate('messages.emptyHint')}</p>
                    </div>
                    {isStudent && (
                      <div className="mt-1 flex flex-wrap justify-center gap-1.5">
                        {quickPrompts.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => void submitMessage(prompt)}
                            className="rounded-xl border border-line bg-canvas px-3 py-1.5 text-[11px] font-medium text-muted transition-colors hover:border-gold-500/60 hover:text-ink cursor-pointer"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  messages.map((msg) => {
                    const mine = msg.sender_user_id === currentUser?.user_id
                    return (
                      <div key={msg.message_id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px] ${mine
                            ? 'rounded-br-sm bg-brand-600 text-white shadow-[0_3px_12px_rgba(1,41,81,0.22)]'
                            : 'rounded-bl-sm border border-line bg-canvas text-ink'
                            }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                          <p className={`mt-1 text-[10px] tabular-nums ${mine ? 'text-white/70' : 'text-muted'}`}>
                            {formatTime(msg.created_at)}
                          </p>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-6 bg-gradient-to-t from-surface to-transparent transition-opacity duration-200 ${scrollEdges.bottom ? 'opacity-100' : 'opacity-0'
                  }`}
              />
            </div>

            <div className="shrink-0 px-3 pb-3 pt-2">
              <div className="flex items-end gap-1.5 rounded-2xl border border-line bg-canvas/80 py-1.5 pl-3.5 pr-1.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] transition-[border-color,box-shadow] duration-200 focus-within:border-gold-500/70">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={draft}
                  onChange={(e) => {
                  const val = e.target.value
                  setDraft(val)
                  if (val.trim()) {
                    emitTyping(true)
                    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current)
                    typingTimerRef.current = window.setTimeout(() => emitTyping(false), 2000)
                  } else {
                    emitTyping(false)
                  }
                }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      void submitMessage()
                    }
                  }}
                  disabled={hasInbox && !selectedStudentId}
                  placeholder={hasInbox && !selectedStudentId ? 'Select a student first...' : translate('messages.placeholder')}
                  style={{ height: '32px', minHeight: '32px', maxHeight: '108px', overflowY: 'hidden' }}
                  className="block w-full min-w-0 flex-1 resize-none border-0 bg-transparent py-[6px] text-xs leading-[20px] text-ink outline-none placeholder:text-muted disabled:opacity-50 sm:text-[13px]"
                />
                <button
                  type="button"
                  onClick={() => void submitMessage()}
                  disabled={!canSend}
                  aria-label={translate('action.send')}
                  title={translate('action.send')}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-all duration-150 active:scale-95 ${canSend
                    ? 'bg-brand-600 text-white shadow-sm hover:bg-brand-700 cursor-pointer'
                    : 'bg-slate-200/70 text-muted/60 cursor-not-allowed'
                    }`}
                >
                  <Send size={14} className="translate-y-[0.5px]" />
                </button>
              </div>
            </div>
        </section>
      </div>

      <Modal
        open={profileOpen && Boolean(activeThread)}
        onClose={() => setProfileOpen(false)}
        title={activeThread?.name || 'Student profile'}
        size="sm"
        footer={
          <button type="button" onClick={() => setProfileOpen(false)} className="btn-secondary btn-sm">
            {language === 'bm' ? 'Tutup' : 'Close'}
          </button>
        }
      >
        {activeThread && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <div className={activeThread.online ? 'rounded-full p-[1.5px] ring-2 ring-gold-500/80' : ''}>
                  <Avatar name={activeThread.name} size={46} />
                </div>
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-surface ${activeThread.online ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{activeThread.name}</p>
                <p className="truncate text-xs tabular-nums text-muted">{activeThread.matrix_no}</p>
              </div>
            </div>

            <dl className="divide-y divide-line/60 rounded-xl border border-line bg-canvas/50 px-3.5 text-xs">
              <div className="py-2.5">
                <dt className="text-[11px] text-muted">{translate('profile.course')}</dt>
                <dd className="mt-0.5 font-medium text-ink">{activeThread.course || '-'}</dd>
              </div>
              <div className="py-2.5">
                <dt className="text-[11px] text-muted">CGPA</dt>
                <dd className="mt-0.5 font-medium tabular-nums text-ink">
                  {activeStudentRecord?.cgpa != null ? Number(activeStudentRecord.cgpa).toFixed(2) : '-'}
                </dd>
              </div>
              <div className="py-2.5">
                <dt className="text-[11px] text-muted">{translate('profile.phone')}</dt>
                <dd className="mt-0.5 font-medium tabular-nums text-ink">
                  {activeStudentRecord?.phone || translate('profile.notProvided')}
                </dd>
              </div>
              {activeStudentUser?.email && (
                <div className="py-2.5">
                  <dt className="text-[11px] text-muted">Email</dt>
                  <dd className="mt-0.5 truncate font-medium text-ink">{activeStudentUser.email}</dd>
                </div>
              )}
            </dl>

            {(activeStudentRecord?.bio || activeStudentRecord?.skills?.length > 0) && (
              <div className="space-y-2">
                {activeStudentRecord?.bio && (
                  <p className="text-xs leading-relaxed text-ink/85">{activeStudentRecord.bio}</p>
                )}
                {activeStudentRecord?.skills?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {activeStudentRecord.skills.map((s: string) => (
                      <SkillTag key={s}>{s}</SkillTag>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
