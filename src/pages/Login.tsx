import { useState, type FormEvent } from 'react'
import { supabase } from '../sync'

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!navigator.onLine) return setError('Tidak ada koneksi internet. Login butuh online.')
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setLoading(false)
    if (error) setError(error.status === 400 ? 'Email atau password salah.' : error.message)
  }

  const field = 'w-full rounded-xl bg-zinc-100 px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-zinc-800'

  return (
    <form onSubmit={submit} className="flex min-h-[80dvh] flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">My Finote</h1>
      <p className="text-zinc-500">Masuk untuk menyinkronkan catatanmu.</p>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-zinc-500">Email</span>
        <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-zinc-500">Password</span>
        <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}
      <button type="submit" disabled={loading} className="rounded-xl bg-emerald-600 py-3 font-semibold text-white disabled:opacity-40">
        {loading ? 'Masuk…' : 'Masuk'}
      </button>
    </form>
  )
}
