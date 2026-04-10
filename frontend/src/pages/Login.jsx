import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login, loading, error, setError } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!username.trim() || !password) return
    await login(username.trim(), password)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-main px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-dark-accent rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/>
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-dark-text">Welcome back!</h1>
          <p className="text-dark-subtext mt-1">Sign in to continue</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-dark-sidebar rounded-xl p-8 shadow-2xl">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          <div className="mb-5">
            <label className="block text-dark-subtext text-xs font-semibold uppercase tracking-wide mb-2">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={e => { setUsername(e.target.value); setError(null) }}
              className="w-full bg-dark-input border border-dark-border rounded-lg px-4 py-3 text-dark-text placeholder-dark-subtext focus:outline-none focus:border-dark-accent transition-colors"
              placeholder="Enter your username"
              autoFocus
            />
          </div>

          <div className="mb-6">
            <label className="block text-dark-subtext text-xs font-semibold uppercase tracking-wide mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={e => { setPassword(e.target.value); setError(null) }}
              className="w-full bg-dark-input border border-dark-border rounded-lg px-4 py-3 text-dark-text placeholder-dark-subtext focus:outline-none focus:border-dark-accent transition-colors"
              placeholder="Enter your password"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-dark-accent hover:bg-dark-accent/90 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition-colors"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

          <p className="text-center text-dark-subtext text-sm mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-dark-accent hover:underline">
              Sign up
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
