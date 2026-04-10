import { useAuth } from '../context/AuthContext'

export default function ProfileModal({ onClose }) {
  const { user } = useAuth()

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-dark-sidebar rounded-xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="text-center">
          <div className="w-20 h-20 rounded-full bg-dark-accent flex items-center justify-center text-2xl text-white font-bold mx-auto mb-4">
            {(user?.display_name || user?.username || '?')[0].toUpperCase()}
          </div>
          <h2 className="text-xl font-bold text-dark-text">{user?.display_name}</h2>
          <p className="text-dark-subtext">@{user?.username}</p>
        </div>

        <div className="mt-6 flex justify-center">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-dark-hover text-dark-text rounded-lg hover:bg-dark-border transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
