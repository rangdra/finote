import { describe, expect, it } from 'vitest'
import { applyKey, formatRupiah } from './money'
import { dayLabel, formatLocalDateTime, monthOf, shiftMonth, timeAgo, todayISO } from './date'
import { initials } from './categoryStyle'
import { expenseByCategory, summarize } from './summary'
import type { Category, Transaction } from '../db'

const tx = (type: Transaction['type'], amount: number, categoryId = 'c1'): Transaction => ({
  id: crypto.randomUUID(),
  type,
  amount,
  categoryId,
  assetId: null,
  date: '2026-12-04',
  note: '',
  createdAt: '',
  updatedAt: '',
  deletedAt: null,
  dirty: 0,
})

describe('money', () => {
  it('format Rupiah', () => {
    expect(formatRupiah(25000)).toBe('Rp25.000')
    expect(formatRupiah(-1500000)).toBe('-Rp1.500.000')
    expect(formatRupiah(0)).toBe('Rp0')
  })
})

describe('keypad', () => {
  it('tambah, 000, hapus, batas digit', () => {
    expect(applyKey(0, '0')).toBe(0)
    expect(applyKey(0, '5')).toBe(5)
    expect(applyKey(25, '000')).toBe(25000)
    expect(applyKey(0, '000')).toBe(0)
    expect(applyKey(25000, 'back')).toBe(2500)
    expect(applyKey(7, 'back')).toBe(0)
    expect(applyKey(999999999999999, '1')).toBe(999999999999999)
  })
})

describe('kategori', () => {
  it('inisial', () => {
    expect(initials('Makan')).toBe('MA')
    expect(initials(' uang  saku ')).toBe('US')
    expect(initials('')).toBe('?')
  })
})

describe('date', () => {
  it('label hari & waktu relatif', () => {
    const today = new Date(2026, 11, 4, 10)
    expect(dayLabel('2026-12-04', today)).toBe('Hari ini')
    expect(dayLabel('2026-12-03', today)).toBe('Kemarin')
    expect(dayLabel('2026-11-30', today)).toBe('Senin, 30 November')
    const now = Date.parse('2026-12-04T10:00:00Z')
    expect(timeAgo('2026-12-04T09:59:40Z', now)).toBe('baru saja')
    expect(timeAgo('2026-12-04T09:55:00Z', now)).toBe('5 menit yang lalu')
    expect(timeAgo('2026-12-04T08:00:00Z', now)).toBe('2 jam yang lalu')
  })

  it('bulan & tanggal lokal', () => {
    expect(todayISO(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(monthOf('2026-12-04')).toBe('2026-12')
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
  })

  it('format tanggal dan jam lokal dari timestamp', () => {
    expect(formatLocalDateTime(new Date(2026, 0, 5, 14, 7).toISOString())).toBe('05/01/26 14:07')
    expect(formatLocalDateTime('')).toBeNull()
  })
})

describe('summary', () => {
  it('ringkasan bulanan', () => {
    expect(summarize([tx('income', 5000000), tx('expense', 20000), tx('expense', 30000)])).toEqual({
      income: 5000000,
      expense: 50000,
      net: 4950000,
    })
    expect(summarize([])).toEqual({ income: 0, expense: 0, net: 0 })
  })
  it('pengeluaran per kategori, abaikan pemasukan', () => {
    const cats = new Map([['c1', { name: 'Makan' } as Category], ['c2', { name: 'Transport' } as Category]])
    const r = expenseByCategory([tx('expense', 25000, 'c1'), tx('expense', 75000, 'c2'), tx('income', 999, 'c1')], cats)
    expect(r.map((x) => [x.name, x.total, x.pct])).toEqual([
      ['Transport', 75000, 75],
      ['Makan', 25000, 25],
    ])
  })
})
