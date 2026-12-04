import { describe, expect, it } from 'vitest'
import { fromRemote, remoteWins, toRemote } from './remote'
import type { Transaction } from '../db'

const local: Transaction = {
  id: 'a',
  type: 'expense',
  amount: 25000,
  categoryId: 'c1',
  assetId: 'a1',
  date: '2026-12-04',
  note: 'kopi',
  createdAt: '2026-12-04T01:00:00.000Z',
  updatedAt: '2026-12-04T02:00:00.000Z',
  deletedAt: null,
  dirty: 1,
}

describe('mapping lokal <-> supabase', () => {
  it('toRemote: snake_case, tambah user_id, buang dirty', () => {
    expect(toRemote({ ...local }, 'u1')).toEqual({
      user_id: 'u1',
      id: 'a',
      type: 'expense',
      amount: 25000,
      category_id: 'c1',
      asset_id: 'a1',
      date: '2026-12-04',
      note: 'kopi',
      created_at: '2026-12-04T01:00:00.000Z',
      updated_at: '2026-12-04T02:00:00.000Z',
      deleted_at: null,
    })
  })

  it('fromRemote: camelCase, timestamp Postgres dinormalisasi, kolom server dibuang, dirty 0', () => {
    const row = {
      ...toRemote({ ...local }, 'u1'),
      created_at: '2026-12-04T01:00:00.123456+00:00',
      updated_at: '2026-12-04T09:00:00+07:00',
      server_updated_at: '2026-12-04T02:00:01+00:00',
    }
    expect(fromRemote(row)).toEqual({
      ...local,
      createdAt: '2026-12-04T01:00:00.123Z',
      updatedAt: '2026-12-04T02:00:00.000Z',
      dirty: 0,
    })
  })
})

describe('last-write-wins', () => {
  it('remote menang hanya jika lebih baru', () => {
    expect(remoteWins(undefined, local)).toBe(true)
    expect(remoteWins(local, { updatedAt: '2026-12-04T02:00:00.001Z' })).toBe(true)
    expect(remoteWins(local, { updatedAt: '2026-12-04T02:00:00.000Z' })).toBe(false)
    expect(remoteWins(local, { updatedAt: '2026-12-04T01:59:59.999Z' })).toBe(false)
  })

  it('beda format zona waktu tetap dibandingkan sebagai waktu, bukan string', () => {
    // 09:00+07:00 == 02:00Z: sama, bukan lebih baru
    expect(remoteWins(local, { updatedAt: '2026-12-04T09:00:00+07:00' })).toBe(false)
  })

  it('soft delete dari perangkat lain ikut diterapkan', () => {
    const deleted = { ...local, deletedAt: '2026-12-04T03:00:00.000Z', updatedAt: '2026-12-04T03:00:00.000Z' }
    expect(remoteWins(local, deleted)).toBe(true)
  })
})
