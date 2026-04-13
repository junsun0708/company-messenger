import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { channelAPI, dmAPI, userAPI } from '../api/client'
import { WebSocketClient } from '../api/websocket'

const ChatContext = createContext(null)

export function useChat() {
  return useContext(ChatContext)
}

export function ChatProvider({ children }) {
  const { user } = useAuth()
  const [channels, setChannels] = useState([])
  const [dmConversations, setDmConversations] = useState([])
  const [users, setUsers] = useState([])
  const [activeChat, setActiveChat] = useState(null) // { type: 'channel'|'dm', id, name }
  const [messages, setMessages] = useState([])
  const [members, setMembers] = useState([])
  const [typingUsers, setTypingUsers] = useState([])
  const [connected, setConnected] = useState(false)
  const wsRef = useRef(null)
  const typingTimerRef = useRef(null)
  const typingClearTimers = useRef({})

  // Load initial data
  useEffect(() => {
    channelAPI.list().then(setChannels).catch(console.error)
    dmAPI.conversations().then(setDmConversations).catch(console.error)
    userAPI.list().then(setUsers).catch(console.error)
  }, [])

  // WebSocket connection
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return

    const ws = new WebSocketClient(token, {
      onOpen: () => setConnected(true),
      onClose: () => setConnected(false),
      onMessage: (data) => handleWsMessage(data),
    })
    ws.connect()
    wsRef.current = ws

    return () => ws.disconnect()
  }, [])

  const handleWsMessage = useCallback((data) => {
    switch (data.type) {
      case 'channel_message':
        setActiveChat(prev => {
          if (prev?.type === 'channel' && prev.id === data.channel_id) {
            setMessages(msgs => [...msgs, data])
          }
          return prev
        })
        break
      case 'dm':
        setActiveChat(prev => {
          const peerId = data.user.id === user?.id ? data.receiver_id : data.user.id
          if (prev?.type === 'dm' && prev.id === peerId) {
            setMessages(msgs => [...msgs, data])
          }
          return prev
        })
        // Refresh DM conversations list
        dmAPI.conversations().then(setDmConversations).catch(console.error)
        break
      case 'typing': {
        const typingKey = data.user_id || data.user?.id
        if (typingKey === user?.id) break
        setTypingUsers(prev => {
          if (prev.find(u => u.id === typingKey)) return prev
          return [...prev, data.user || { id: typingKey }]
        })
        // Clear typing after 3s
        if (typingClearTimers.current[typingKey]) {
          clearTimeout(typingClearTimers.current[typingKey])
        }
        typingClearTimers.current[typingKey] = setTimeout(() => {
          setTypingUsers(prev => prev.filter(u => u.id !== typingKey))
          delete typingClearTimers.current[typingKey]
        }, 3000)
        break
      }
      case 'online_status':
        setUsers(prev => prev.map(u =>
          u.id === data.user_id ? { ...u, is_online: data.is_online } : u
        ))
        setMembers(prev => prev.map(m =>
          m.id === data.user_id ? { ...m, is_online: data.is_online } : m
        ))
        break
    }
  }, [user?.id])

  // Load messages when active chat changes
  useEffect(() => {
    if (!activeChat) return
    setMessages([])
    setTypingUsers([])
    setMembers([])

    if (activeChat.type === 'channel') {
      channelAPI.messages(activeChat.id).then(msgs => setMessages(Array.isArray(msgs) ? msgs.reverse() : [])).catch(console.error)
      channelAPI.members(activeChat.id).then(setMembers).catch(console.error)
    } else {
      dmAPI.messages(activeChat.id).then(msgs => setMessages(Array.isArray(msgs) ? msgs.reverse() : [])).catch(console.error)
    }
  }, [activeChat?.type, activeChat?.id])

  function sendMessage(content, fileUrl, fileName) {
    if (!activeChat || !wsRef.current) return
    const payload = activeChat.type === 'channel'
      ? { type: 'channel_message', content, channel_id: activeChat.id, file_url: fileUrl, file_name: fileName }
      : { type: 'dm', content, receiver_id: activeChat.id, file_url: fileUrl, file_name: fileName }
    wsRef.current.send(payload)
  }

  function sendTyping() {
    if (!activeChat || !wsRef.current) return
    if (typingTimerRef.current) return
    const payload = activeChat.type === 'channel'
      ? { type: 'typing', channel_id: activeChat.id }
      : { type: 'typing', receiver_id: activeChat.id }
    wsRef.current.send(payload)
    typingTimerRef.current = setTimeout(() => {
      typingTimerRef.current = null
    }, 2000)
  }

  async function createChannel(name, description, is_private = false) {
    const ch = await channelAPI.create(name, description, is_private)
    setChannels(prev => [...prev, ch])
    return ch
  }

  async function inviteToChannel(channelId, userIds) {
    return channelAPI.invite(channelId, userIds)
  }

  async function joinChannel(id) {
    await channelAPI.join(id)
    const updated = await channelAPI.list()
    setChannels(updated)
  }

  async function loadMoreMessages() {
    if (!activeChat || messages.length === 0) return
    const oldest = messages[0]
    let older
    if (activeChat.type === 'channel') {
      older = await channelAPI.messages(activeChat.id, oldest.id)
    } else {
      older = await dmAPI.messages(activeChat.id, oldest.id)
    }
    if (older.length > 0) {
      const reversed = older.reverse ? older.reverse() : older
      setMessages(prev => [...reversed, ...prev])
    }
    return older.length
  }

  async function startDm(userId) {
    const target = users.find(u => u.id === userId)
    if (target) {
      setActiveChat({ type: 'dm', id: userId, name: target.display_name || target.username })
    }
  }

  return (
    <ChatContext.Provider value={{
      channels, dmConversations, users, activeChat, messages, members,
      typingUsers, connected,
      setActiveChat, sendMessage, sendTyping, createChannel, joinChannel,
      inviteToChannel, loadMoreMessages, startDm, setChannels,
    }}>
      {children}
    </ChatContext.Provider>
  )
}
