import { useChat } from '../context/ChatContext'

export default function MemberPanel() {
  const { members, startDm } = useChat()

  const online = members.filter(m => m.is_online)
  const offline = members.filter(m => !m.is_online)

  return (
    <div className="w-60 h-full bg-dark-sidebar border-l border-dark-border shrink-0 overflow-y-auto hidden lg:block">
      <div className="p-4">
        {online.length > 0 && (
          <>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-dark-subtext mb-2">
              Online — {online.length}
            </h3>
            {online.map(m => (
              <MemberItem key={m.id} member={m} online onDm={() => startDm(m.id)} />
            ))}
          </>
        )}

        {offline.length > 0 && (
          <>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-dark-subtext mb-2 mt-4">
              Offline — {offline.length}
            </h3>
            {offline.map(m => (
              <MemberItem key={m.id} member={m} online={false} onDm={() => startDm(m.id)} />
            ))}
          </>
        )}
      </div>
    </div>
  )
}

function MemberItem({ member, online, onDm }) {
  return (
    <button
      onClick={onDm}
      className="w-full flex items-center px-2 py-1.5 rounded hover:bg-dark-hover transition-colors group"
    >
      <div className="relative mr-2">
        <div className={`w-8 h-8 rounded-full bg-dark-accent flex items-center justify-center text-xs text-white font-semibold ${!online ? 'opacity-50' : ''}`}>
          {member.avatar_url ? (
            <img src={member.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover" />
          ) : (
            (member.display_name || member.username)[0].toUpperCase()
          )}
        </div>
        <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-dark-sidebar ${online ? 'bg-green-500' : 'bg-dark-subtext'}`} />
      </div>
      <span className={`text-sm truncate ${online ? 'text-dark-text' : 'text-dark-subtext'}`}>
        {member.display_name || member.username}
      </span>
    </button>
  )
}
