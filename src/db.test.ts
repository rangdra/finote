import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { activeTransactionCount, addCategory, archiveCategory, clearAllTransactions, db, importTransactions } from './db'
import type { ParsedTx } from './lib/importRows'

const row = (p: Partial<ParsedTx> = {}): ParsedTx => ({ type: 'expense', amount: 5000, categoryName: 'Uang Jajan', date: '2026-12-03', note: 'Jajan', ...p })

beforeEach(async () => {
  await db.delete()
  await db.open() // memicu populate kategori default
})

describe('importTransactions', () => {
  it('mencocokkan kategori tanpa beda huruf, membuat yang belum ada, menandai dirty', async () => {
    await addCategory('Uang jajan', 'expense')
    const r = await importTransactions([row(), row({ categoryName: 'Only jajan' }), row({ type: 'income', categoryName: 'gaji', amount: 9 })])
    expect(r).toEqual({ added: 3, duplicates: 0, newCategories: ['Only jajan'] })
    const cats = await db.categories.toArray()
    expect(cats.filter((c) => c.name.toLowerCase() === 'uang jajan')).toHaveLength(1)
    expect(cats.filter((c) => c.name.toLowerCase() === 'gaji')).toHaveLength(1) // default "Gaji" dipakai
    expect((await db.transactions.toArray()).every((t) => t.dirty === 1)).toBe(true)
  })

  it('import ulang file yang sama tidak membuat dobel; baris identik di file tetap masuk sekali-per-baris', async () => {
    const file = [row(), row(), row({ amount: 7000 })]
    expect(await importTransactions(file)).toMatchObject({ added: 3, duplicates: 0 })
    expect(await importTransactions(file)).toMatchObject({ added: 0, duplicates: 3 })
    expect(await importTransactions([...file, row()])).toMatchObject({ added: 1, duplicates: 3 })
    expect(await db.transactions.count()).toBe(4)
  })

  it('transaksi terhapus tidak dihitung sebagai duplikat; kategori aktif diutamakan dari arsip', async () => {
    await importTransactions([row({ categoryName: 'Makan' })])
    const t = (await db.transactions.toArray())[0]
    await db.transactions.update(t.id, { deletedAt: new Date().toISOString() })
    expect(await importTransactions([row({ categoryName: 'Makan' })])).toMatchObject({ added: 1, duplicates: 0 })

    const old = await db.categories.filter((c) => c.name === 'Transport').first()
    await archiveCategory(old!.id)
    await addCategory('Transport', 'expense')
    await importTransactions([row({ categoryName: 'transport', note: 'ojek' })])
    const imported = await db.transactions.filter((x) => x.note === 'ojek').first()
    expect(imported!.categoryId).not.toBe(old!.id)
  })
})

describe('clearAllTransactions', () => {
  it('soft delete semua transaksi aktif + dirty, kategori tetap', async () => {
    await importTransactions([row(), row({ amount: 7000 }), row({ type: 'income', categoryName: 'Gaji' })])
    const cats = await db.categories.count()
    expect(await activeTransactionCount()).toBe(3)
    await clearAllTransactions()
    expect(await activeTransactionCount()).toBe(0)
    const all = await db.transactions.toArray()
    expect(all).toHaveLength(3) // baris tetap ada agar penghapusan tersinkron
    expect(all.every((t) => t.deletedAt && t.dirty === 1 && t.updatedAt === t.deletedAt)).toBe(true)
    expect(await db.categories.count()).toBe(cats)
  })
})
