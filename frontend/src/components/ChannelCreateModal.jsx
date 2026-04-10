import { useState } from 'react'
import { useChat } from '../context/ChatContext'

export default function ChannelCreateModal({ onClose }) {
  const { createChannel, setActiveChat } = useChat()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError(null)
    try {
      const ch = await createChannel(name.trim().toLowerCase().replace(/\s+/g, '-'), description.trim())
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
          <div className="mb-4">
            <label className="block text-dark-subtext text-xs font-semibold uppercase tracking-wide mb-2">
              Channel Name
            </label>
            <div className="flex items-center bg-dark-input border border-dark-border rounded-lg px-3">
              <span className="text-dark-subtext text-lg mr-1">#</span>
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

          <div className="mb-6">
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
              {loading ? 'Creating...' : 'Create Channel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
