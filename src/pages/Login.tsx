import { useState, type FormEvent } from 'react'
import { supabase } from '../sync'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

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

  const field = 'h-13 rounded-2xl border-0 bg-card px-4 text-base shadow-card dark:bg-card'

  return (
    <form onSubmit={submit} className="flex min-h-[85dvh] flex-col justify-center gap-5 px-6">
      <img src="/favicon.svg" alt="" className="size-16 rounded-2xl" />
      <div>
        <h1 className="text-[26px] font-bold tracking-tight">My Finote</h1>
        <p className="mt-1 text-muted-foreground">Masuk untuk menyinkronkan catatanmu.</p>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="px-1 text-sm font-medium">Email</span>
        <Input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="px-1 text-sm font-medium">Password</span>
        <Input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
      </label>
      {error && (
        <p role="alert" className="px-1 text-sm text-expense">
          {error}
        </p>
      )}
      <Button type="submit" size="xl" disabled={loading} className="mt-1 shadow-fab">
        {loading ? 'Masuk…' : 'Masuk'}
      </Button>
    </form>
  )
}
