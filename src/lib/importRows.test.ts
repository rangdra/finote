import { describe, expect, it } from 'vitest'
import { dedupeKey, parseRows, toDate } from './importRows'

const H = ['Periode', 'Aset', 'Kategori', 'Sub kategori', 'Catatan', 'IDR', 'Pendapatan/Pengeluaran']

describe('toDate', () => {
  it('Date (UTC dari reader), serial Excel, dan teks dd/MM/yyyy', () => {
    expect(toDate(new Date(Date.UTC(2026, 10, 4, 23, 50)))).toBe('2026-11-04') // jam 23:50 tidak menggeser hari
    expect(toDate(46359.9965625)).toBe('2026-12-03')
    expect(toDate('4/12/2026')).toBe('2026-12-04')
    expect(toDate('2026-12-04 10:00')).toBe('2026-12-04')
    expect(toDate('besok')).toBe(null)
    expect(toDate(null)).toBe(null)
  })
})

describe('parseRows', () => {
  it('memetakan baris, merapikan teks, melewati yang tidak valid', () => {
    const r = parseRows([
      H,
      [new Date(Date.UTC(2026, 11, 3, 9)), 'Bank', 'Uang Jajan ', '', ' Mie  ayam ', 23000, 'Pengeluaran'],
      [46359.5, 'Bank', 'Gaji', '', '', '8500000', 'Pendapatan'],
      [46359.5, 'Bank', 'Bank', '', '', 50000, 'Transfer-Out'],
      ['xx', 'Bank', 'Makan', '', '', 1000, 'Pengeluaran'],
      [46359.5, 'Bank', 'Makan', '', '', 0, 'Pengeluaran'],
      [46359.5, 'Bank', '', '', '', 1500.6, 'Pengeluaran'],
      [null, null, null, null, null, null, null],
    ])
    expect(r.txs).toEqual([
      { type: 'expense', amount: 23000, date: '2026-12-03', categoryName: 'Uang Jajan', assetName: 'Bank', note: 'Mie ayam' },
      { type: 'income', amount: 8500000, date: '2026-12-03', categoryName: 'Gaji', assetName: 'Bank', note: '' },
      { type: 'expense', amount: 1501, date: '2026-12-03', categoryName: 'Lainnya', assetName: 'Bank', note: '' },
    ])
    expect(r.skipped).toEqual({ 'jenis "Transfer-Out"': 1, 'tanggal tidak valid': 1, 'nominal kosong': 1 })
  })

  it('kolom Aset opsional; kolom "Aset" kedua (nominal) diabaikan', () => {
    const r = parseRows([
      ['Periode', 'Aset', 'Kategori', 'IDR', 'Pendapatan/Pengeluaran', 'Aset'],
      [46359.5, ' tunai ', 'Makan', 1000, 'Pengeluaran', 1000],
    ])
    expect(r.txs[0].assetName).toBe('tunai')
    expect(parseRows([['Periode', 'Kategori', 'IDR', 'Pendapatan/Pengeluaran'], [46359.5, 'Makan', 1000, 'Pengeluaran']]).txs[0].assetName).toBe('')
  })

  it('menolak file dengan kolom wajib yang hilang', () => {
    expect(() => parseRows([['Tanggal', 'Jumlah']])).toThrow(/Periode, Kategori, IDR, Pendapatan\/Pengeluaran/)
    expect(() => parseRows([])).toThrow(/Format tidak dikenali/)
  })

  it('kunci duplikat tidak peka huruf besar pada kategori', () => {
    const a = { date: '2026-12-03', type: 'expense', amount: 1, categoryName: 'Uang Jajan', note: 'x' }
    expect(dedupeKey(a)).toBe(dedupeKey({ ...a, categoryName: 'uang jajan' }))
    expect(dedupeKey(a)).not.toBe(dedupeKey({ ...a, note: 'y' }))
  })
})
