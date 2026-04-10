import { useState, useRef, useEffect, useCallback } from 'react'
import { useChat } from '../context/ChatContext'
import { fileAPI } from '../api/client'
import MessageItem from './MessageItem'

export default function ChatView({ onToggleMembers, showMembers }) {
  const { activeChat, messages, typingUsers, sendMessage, sendTyping, loadMoreMessages } = useChat()
  const [input, setInput] = useState('')
  const [uploading, setUploading] = useState(false)
  const messagesEndRef = useRef(null)
  const messagesContainerRef = useRef(null)
  const fileInputRef = useRef(null)
  const [isAtBottom, setIsAtBottom] = useState(true)

  const scrollToBottom = useCallback(() => {
    if (isAtBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [isAtBottom])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  // Auto-scroll on chat change
  useEffect(() => {
    setIsAtBottom(true)
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView()
    }, 100)
  }, [activeChat?.id])

  function handleScroll(e) {
    const { scrollTop, scrollHeight, clientHeight } = e.target
    setIsAtBottom(scrollHeight - scrollTop - clientHeight < 50)

    // Load more when scrolled to top
    if (scrollTop === 0 && messages.length > 0) {
      const prevHeight = scrollHeight
      loadMoreMessages().then(count => {
        if (count > 0) {
          requestAnimationFrame(() => {
            e.target.scrollTop = e.target.scrollHeight - prevHeight
          })
        }
      })
    }
  }

  async function handleSend(e) {
    e.preventDefault()
    if (!input.trim() && !uploading) return
    sendMessage(input.trim())
    setInput('')
  }

  function handleInputChange(e) {
    setInput(e.target.value)
    sendTyping()
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend(e)
    }
  }

  async function handleFileSelect(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const result = await fileAPI.upload(file)
      sendMessage('', result.file_url, result.file_name)
    } catch (err) {
      console.error('Upload failed:', err)
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  // Group messages by user and time
  const groupedMessages = messages.reduce((groups, msg, i) => {
    const prev = messages[i - 1]
    const sameUser = prev && prev.user?.id === msg.user?.id
    const withinTime = prev && (new Date(msg.created_at) - new Date(prev.created_at)) < 5 * 60 * 1000
    if (sameUser && withinTime) {
      msg._grouped = true
    }
    groups.push(msg)
    return groups
  }, [])

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-dark-main">
      {/* Header */}
      <div className="h-14 px-4 flex items-center border-b border-dark-border shrink-0">
        <div className="flex items-center flex-1 min-w-0">
          {activeChat.type === 'channel' ? (
            <>
              <span className="text-dark-subtext text-xl mr-2">#</span>
              <span className="font-semibold text-dark-text truncate">{activeChat.name}</span>
            </>
          ) : (
            <>
              <div className="w-6 h-6 rounded-full bg-dark-accent flex items-center justify-center text-xs text-white font-semibold mr-2">
                {activeChat.name[0].toUpperCase()}
              </div>
              <span className="font-semibold text-dark-text truncate">{activeChat.name}</span>
            </>
          )}
        </div>

        {activeChat.type === 'channel' && (
          <button
            onClick={onToggleMembers}
            className={`p-2 rounded transition-colors ${showMembers ? 'bg-dark-hover text-dark-text' : 'text-dark-subtext hover:text-dark-text'}`}
            title="Toggle members"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
            </svg>
          </button>
        )}
      </div>

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-2"
      >
        {groupedMessages.map(msg => (
          <MessageItem key={msg.id} message={msg} grouped={msg._grouped} />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <div className="px-4 py-1 text-xs text-dark-subtext">
          <span className="inline-flex items-center">
            <span className="flex space-x-0.5 mr-2">
              <span className="w-1.5 h-1.5 bg-dark-subtext rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 bg-dark-subtext rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 bg-dark-subtext rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </span>
            {typingUsers.map(u => u.display_name || u.username).join(', ')} is typing...
          </span>
        </div>
      )}

      {/* Input */}
      <div className="px-4 pb-4 pt-1 shrink-0">
        <form onSubmit={handleSend} className="flex items-end bg-dark-input border border-dark-border rounded-lg">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="p-3 text-dark-subtext hover:text-dark-text transition-colors shrink-0"
            title="Attach file"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
          </button>
          <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" />

          <textarea
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={`Message ${activeChat.type === 'channel' ? '#' + activeChat.name : activeChat.name}`}
            className="flex-1 bg-transparent text-dark-text placeholder-dark-subtext px-1 py-3 resize-none focus:outline-none max-h-32"
            rows={1}
          />

          <button
            type="submit"
            disabled={!input.trim() || uploading}
            className="p-3 text-dark-accent hover:text-dark-accent/80 disabled:text-dark-subtext disabled:opacity-50 transition-colors shrink-0"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </form>
      </div>
    </div>
  )
}
