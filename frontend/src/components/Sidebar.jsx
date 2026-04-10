import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useChat } from '../context/ChatContext'
import ChannelCreateModal from './ChannelCreateModal'

export default function Sidebar({ onClose }) {
  const { user, logout } = useAuth()
  const { channels, dmConversations, users, activeChat, setActiveChat, startDm } = useChat()
  const [showCreateChannel, setShowCreateChannel] = useState(false)
  const [showDmList, setShowDmList] = useState(false)
  const [channelsExpanded, setChannelsExpanded] = useState(true)
  const [dmsExpanded, setDmsExpanded] = useState(true)

  function selectChannel(ch) {
    setActiveChat({ type: 'channel', id: ch.id, name: ch.name })
    onClose?.()
  }

  function selectDm(conv) {
    setActiveChat({ type: 'dm', id: conv.user.id, name: conv.user.display_name || conv.user.username })
    onClose?.()
  }

  function handleStartDm(u) {
    startDm(u.id)
    setShowDmList(false)
    onClose?.()
  }

  return (
    <>
      <div className="w-64 h-screen bg-dark-sidebar flex flex-col border-r border-dark-border">
        {/* Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-dark-border shrink-0">
          <h1 className="font-bold text-dark-text text-lg truncate">Messenger</h1>
        </div>

        {/* Channels */}
        <div className="flex-1 overflow-y-auto py-2">
          <div className="px-2 mb-1">
            <button
              onClick={() => setChannelsExpanded(!channelsExpanded)}
              className="flex items-center w-full text-xs font-semibold uppercase tracking-wide text-dark-subtext hover:text-dark-text px-2 py-1"
            >
              <svg className={`w-3 h-3 mr-1 transition-transform ${channelsExpanded ? 'rotate-90' : ''}`} fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
              Channels
              <span className="ml-auto" onClick={e => { e.stopPropagation(); setShowCreateChannel(true) }}>
                <svg className="w-4 h-4 hover:text-dark-text" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </span>
            </button>
          </div>

          {channelsExpanded && channels.map(ch => (
            <button
              key={ch.id}
              onClick={() => selectChannel(ch)}
              className={`w-full text-left px-4 py-1.5 flex items-center text-sm rounded-md mx-1 transition-colors ${
                activeChat?.type === 'channel' && activeChat.id === ch.id
                  ? 'bg-dark-hover text-dark-text'
                  : 'text-dark-subtext hover:bg-dark-hover hover:text-dark-text'
              }`}
              style={{ width: 'calc(100% - 8px)' }}
            >
              {ch.is_private ? (
                <svg className="w-3.5 h-3.5 text-yellow-400 mr-2 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd"/>
                </svg>
              ) : (
                <span className="text-dark-subtext mr-2 text-lg">#</span>
              )}
              <span className="truncate">{ch.name}</span>
            </button>
          ))}

          {/* DMs */}
          <div className="px-2 mt-4 mb-1">
            <button
              onClick={() => setDmsExpanded(!dmsExpanded)}
              className="flex items-center w-full text-xs font-semibold uppercase tracking-wide text-dark-subtext hover:text-dark-text px-2 py-1"
            >
              <svg className={`w-3 h-3 mr-1 transition-transform ${dmsExpanded ? 'rotate-90' : ''}`} fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
              Direct Messages
              <span className="ml-auto" onClick={e => { e.stopPropagation(); setShowDmList(!showDmList) }}>
                <svg className="w-4 h-4 hover:text-dark-text" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </span>
            </button>
          </div>

          {dmsExpanded && dmConversations.map(conv => (
            <button
              key={conv.user.id}
              onClick={() => selectDm(conv)}
              className={`w-full text-left px-4 py-1.5 flex items-center text-sm rounded-md mx-1 transition-colors ${
                activeChat?.type === 'dm' && activeChat.id === conv.user.id
                  ? 'bg-dark-hover text-dark-text'
                  : 'text-dark-subtext hover:bg-dark-hover hover:text-dark-text'
              }`}
              style={{ width: 'calc(100% - 8px)' }}
            >
              <div className="relative mr-2">
                <div className="w-6 h-6 rounded-full bg-dark-accent flex items-center justify-center text-xs text-white font-semibold">
                  {(conv.user.display_name || conv.user.username)[0].toUpperCase()}
                </div>
                {conv.user.is_online && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-dark-sidebar" />
                )}
              </div>
              <span className="truncate flex-1">{conv.user.display_name || conv.user.username}</span>
              {conv.unread_count > 0 && (
                <span className="bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 ml-1">
                  {conv.unread_count}
                </span>
              )}
            </button>
          ))}

          {/* New DM user list popup */}
          {showDmList && (
            <div className="mx-2 mt-1 bg-dark-main border border-dark-border rounded-lg shadow-xl max-h-48 overflow-y-auto">
              {users.filter(u => u.id !== user?.id).map(u => (
                <button
                  key={u.id}
                  onClick={() => handleStartDm(u)}
                  className="w-full text-left px-3 py-2 flex items-center text-sm hover:bg-dark-hover transition-colors"
                >
                  <div className="relative mr-2">
                    <div className="w-6 h-6 rounded-full bg-dark-accent flex items-center justify-center text-xs text-white font-semibold">
                      {(u.display_name || u.username)[0].toUpperCase()}
                    </div>
                    {u.is_online && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-dark-main" />
                    )}
                  </div>
                  <span className="text-dark-text">{u.display_name || u.username}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* User profile */}
        <div className="h-14 px-3 flex items-center border-t border-dark-border shrink-0 bg-dark-sidebar">
          <div className="w-8 h-8 rounded-full bg-dark-accent flex items-center justify-center text-sm text-white font-semibold mr-2">
            {(user?.display_name || user?.username || '?')[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-dark-text truncate">{user?.display_name || user?.username}</div>
            <div className="text-xs text-dark-subtext truncate">@{user?.username}</div>
          </div>
          <button
            onClick={logout}
            className="text-dark-subtext hover:text-dark-text p-1.5 rounded transition-colors"
            title="Logout"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>

      {showCreateChannel && <ChannelCreateModal onClose={() => setShowCreateChannel(false)} />}
    </>
  )
}
