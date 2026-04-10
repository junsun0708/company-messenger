import { useState } from 'react'
import { useChat } from '../context/ChatContext'
import { useAuth } from '../context/AuthContext'

export default function ChannelCreateModal({ onClose }) {
  const { createChannel, setActiveChat, users, inviteToChannel } = useChat()
  const { user } = useAuth()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)
  const [selectedUsers, setSelectedUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const otherUsers = users.filter(u => u.id !== user?.id)

  function toggleUser(uid) {
    setSelectedUsers(prev =>
      prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
    )
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError(null)
    try {
      const ch = await createChannel(
        name.trim().toLowerCase().replace(/\s+/g, '-'),
        description.trim(),
        isPrivate
      )
      // 비밀방이면 선택된 멤버 초대
      if (isPrivate && selectedUsers.length > 0) {
        await inviteToChannel(ch.id, selectedUsers)
      }
      setActiveChat({ type: 'channel', id: ch.id, name: ch.name })
      onClose()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-dark-sidebar rounded-xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-bold text-dark-text mb-1">Create a Channel</h2>
        <p className="text-sm text-dark-subtext mb-5">Channels are where your team communicates</p>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-2 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* 비밀방 토글 */}
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="text-dark-text text-sm font-medium flex items-center gap-1.5">
                {isPrivate ? (
                  <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd"/>
                  </svg>
                ) : (
                  <span className="text-lg leading-none">#</span>
                )}
                {isPrivate ? 'Private Channel' : 'Public Channel'}
              </div>
              <p className="text-xs text-dark-subtext mt-0.5">
                {isPrivate ? '초대된 멤버만 참여 가능' : '누구나 참여 가능'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsPrivate(!isPrivate)}
              className={`relative w-11 h-6 rounded-full transition-colors ${isPrivate ? 'bg-dark-accent' : 'bg-dark-border'}`}
            >
              <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform shadow ${isPrivate ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
            </button>
          </div>

          <div className="mb-4">
            <label className="block text-dark-subtext text-xs font-semibold uppercase tracking-wide mb-2">
              Channel Name
            </label>
            <div className="flex items-center bg-dark-input border border-dark-border rounded-lg px-3">
              {isPrivate ? (
                <svg className="w-4 h-4 text-yellow-400 mr-1.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd"/>
                </svg>
              ) : (
                <span className="text-dark-subtext text-lg mr-1">#</span>
              )}
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                className="flex-1 bg-transparent text-dark-text py-3 focus:outline-none"
                placeholder="e.g. project-alpha"
                autoFocus
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-dark-subtext text-xs font-semibold uppercase tracking-wide mb-2">
              Description <span className="normal-case font-normal">(optional)</span>
            </label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full bg-dark-input border border-dark-border rounded-lg px-4 py-3 text-dark-text placeholder-dark-subtext focus:outline-none focus:border-dark-accent transition-colors"
              placeholder="What's this channel about?"
            />
          </div>

          {/* 비밀방일 때 멤버 초대 */}
          {isPrivate && otherUsers.length > 0 && (
            <div className="mb-4">
              <label className="block text-dark-subtext text-xs font-semibold uppercase tracking-wide mb-2">
                Invite Members
              </label>
              <div className="bg-dark-input border border-dark-border rounded-lg max-h-36 overflow-y-auto">
                {otherUsers.map(u => (
                  <label
                    key={u.id}
                    className="flex items-center px-3 py-2 hover:bg-dark-hover cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(u.id)}
                      onChange={() => toggleUser(u.id)}
                      className="w-4 h-4 rounded border-dark-border text-dark-accent focus:ring-dark-accent bg-dark-main mr-3"
                    />
                    <div className="w-6 h-6 rounded-full bg-dark-accent flex items-center justify-center text-xs text-white font-semibold mr-2">
                      {(u.display_name || u.username)[0].toUpperCase()}
                    </div>
                    <span className="text-dark-text text-sm">{u.display_name || u.username}</span>
                    {u.is_online && (
                      <span className="ml-auto w-2 h-2 bg-green-500 rounded-full" />
                    )}
                  </label>
                ))}
              </div>
              {selectedUsers.length > 0 && (
                <p className="text-xs text-dark-subtext mt-1">{selectedUsers.length}명 선택됨</p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-dark-subtext hover:text-dark-text transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || loading}
              className="bg-dark-accent hover:bg-dark-accent/90 disabled:opacity-50 text-white font-medium text-sm px-6 py-2 rounded-lg transition-colors"
            >
              {loading ? 'Creating...' : isPrivate ? 'Create Private Channel' : 'Create Channel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
