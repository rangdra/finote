// Konversi baris lokal (camelCase, Dexie) <-> baris Supabase (snake_case) dan aturan last-write-wins.

const TIMESTAMPS = new Set(['createdAt', 'updatedAt', 'archivedAt', 'deletedAt'])
const SERVER_ONLY = new Set(['user_id', 'server_updated_at'])

const snake = (k: string) => k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase())
const camel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())

export function toRemote(row: Record<string, unknown>, userId: string) {
  const out: Record<string, unknown> = { user_id: userId }
  for (const [k, v] of Object.entries(row)) if (k !== 'dirty') out[snake(k)] = v
  return out
}

export function fromRemote<T>(row: Record<string, unknown>): T {
  const out: Record<string, unknown> = { dirty: 0 }
  for (const [k, v] of Object.entries(row)) {
    if (SERVER_ONLY.has(k)) continue
    const key = camel(k)
    // Postgres mengembalikan "…+00:00" dengan mikrodetik; samakan dengan format toISOString() lokal
    out[key] = TIMESTAMPS.has(key) && typeof v === 'string' ? new Date(v).toISOString() : v
  }
  return out as T
}

/** true jika versi remote harus menimpa lokal */
export const remoteWins = (local: { updatedAt: string } | undefined, remote: { updatedAt: string }) =>
  !local || Date.parse(remote.updatedAt) > Date.parse(local.updatedAt)
