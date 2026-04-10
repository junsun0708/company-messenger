function formatTime(dateStr) {
  const d = new Date(dateStr)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  const isYesterday = d.toDateString() === yesterday.toDateString()

  const time = d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
  if (isToday) return time
  if (isYesterday) return `Yesterday ${time}`
  return d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' }) + ' ' + time
}

function isImageFile(url) {
  return /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(url)
}

export default function MessageItem({ message, grouped }) {
  const { user, content, created_at, file_url, file_name } = message

  if (grouped) {
    return (
      <div className="pl-14 py-0.5 hover:bg-dark-hover/50 group px-2 -mx-2 rounded">
        <div className="text-sm text-dark-text whitespace-pre-wrap break-words">{content}</div>
        {file_url && <FileAttachment url={file_url} name={file_name} />}
      </div>
    )
  }

  return (
    <div className="flex py-2 hover:bg-dark-hover/50 group px-2 -mx-2 rounded mt-1">
      {/* Avatar */}
      <div className="w-10 h-10 rounded-full bg-dark-accent flex items-center justify-center text-sm text-white font-semibold shrink-0 mr-3">
        {user?.avatar_url ? (
          <img src={user.avatar_url} alt="" className="w-10 h-10 rounded-full object-cover" />
        ) : (
          (user?.display_name || user?.username || '?')[0].toUpperCase()
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="font-semibold text-sm text-dark-text hover:underline cursor-pointer">
            {user?.display_name || user?.username}
          </span>
          <span className="text-xs text-dark-subtext">{formatTime(created_at)}</span>
        </div>
        {content && (
          <div className="text-sm text-dark-text whitespace-pre-wrap break-words mt-0.5">{content}</div>
        )}
        {file_url && <FileAttachment url={file_url} name={file_name} />}
      </div>
    </div>
  )
}

function FileAttachment({ url, name }) {
  if (isImageFile(url)) {
    return (
      <div className="mt-2">
        <a href={url} target="_blank" rel="noopener noreferrer">
          <img src={url} alt={name || 'image'} className="max-w-sm max-h-64 rounded-lg border border-dark-border" />
        </a>
        {name && <div className="text-xs text-dark-subtext mt-1">{name}</div>}
      </div>
    )
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2 inline-flex items-center gap-2 bg-dark-sidebar border border-dark-border rounded-lg px-3 py-2 hover:bg-dark-hover transition-colors"
    >
      <svg className="w-5 h-5 text-dark-subtext" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
      </svg>
      <span className="text-sm text-dark-accent">{name || 'Download file'}</span>
    </a>
  )
}
