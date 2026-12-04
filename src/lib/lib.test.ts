import { describe, expect, it } from 'vitest'
import { formatAmountInput, formatRupiah, parseAmount } from './money'
import { monthOf, shiftMonth, todayISO } from './date'
import { expenseByCategory, summarize } from './summary'
import type { Category, Transaction } from '../db'

const tx = (type: Transaction['type'], amount: number, categoryId = 'c1'): Transaction => ({
  id: crypto.randomUUID(),
  type,
  amount,
  categoryId,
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
  it('parse & format input', () => {
    expect(parseAmount('Rp 25.000')).toBe(25000)
    expect(parseAmount('abc')).toBe(0)
    expect(parseAmount('9'.repeat(20))).toBe(999999999999999)
    expect(formatAmountInput(1234567)).toBe('1.234.567')
    expect(formatAmountInput(0)).toBe('')
  })
})

describe('date', () => {
  it('bulan & tanggal lokal', () => {
    expect(todayISO(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(monthOf('2026-12-04')).toBe('2026-12')
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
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
