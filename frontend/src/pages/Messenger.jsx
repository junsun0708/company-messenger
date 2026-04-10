import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import ChatView from '../components/ChatView'
import MemberPanel from '../components/MemberPanel'
import { useChat } from '../context/ChatContext'

export default function Messenger() {
  const { activeChat } = useChat()
  const [showMembers, setShowMembers] = useState(false)
  const [showSidebar, setShowSidebar] = useState(true)

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Mobile sidebar toggle */}
      <button
        onClick={() => setShowSidebar(!showSidebar)}
        className="md:hidden fixed top-3 left-3 z-50 bg-dark-sidebar p-2 rounded-lg"
      >
        <svg className="w-5 h-5 text-dark-subtext" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Sidebar */}
      <div className={`${showSidebar ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 fixed md:relative z-40 transition-transform duration-200 ease-in-out`}>
        <Sidebar onClose={() => setShowSidebar(false)} />
      </div>

      {/* Overlay for mobile sidebar */}
      {showSidebar && (
        <div className="md:hidden fixed inset-0 bg-black/50 z-30" onClick={() => setShowSidebar(false)} />
      )}

      {/* Chat area */}
      <div className="flex-1 flex min-w-0">
        {activeChat ? (
          <>
            <ChatView onToggleMembers={() => setShowMembers(!showMembers)} showMembers={showMembers} />
            {showMembers && activeChat.type === 'channel' && <MemberPanel />}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-dark-main">
            <div className="text-center">
              <div className="w-20 h-20 bg-dark-sidebar rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-dark-subtext" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/>
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-dark-text mb-2">Select a conversation</h2>
              <p className="text-dark-subtext">Choose a channel or DM to start chatting</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
