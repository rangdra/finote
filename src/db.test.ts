import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { activeTransactionCount, addAsset, addCategory, archiveAsset, archiveCategory, byCategoryOrder, clearAllTransactions, db, importTransactions, reorderCategories } from './db'
import type { ParsedTx } from './lib/importRows'

const row = (p: Partial<ParsedTx> = {}): ParsedTx => ({ type: 'expense', amount: 5000, categoryName: 'Uang Jajan', assetName: '', date: '2026-12-03', note: 'Jajan', ...p })

beforeEach(async () => {
  await db.delete()
  await db.open() // memicu populate kategori default
})

describe('importTransactions', () => {
  it('mencocokkan kategori tanpa beda huruf, membuat yang belum ada, menandai dirty', async () => {
    await addCategory('Uang jajan', 'expense')
    const r = await importTransactions([row(), row({ categoryName: 'Only jajan' }), row({ type: 'income', categoryName: 'gaji', amount: 9 })])
    expect(r).toEqual({ added: 3, duplicates: 0, newCategories: ['Only jajan'], newAssets: [] })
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

describe('aset', () => {
  it('aset default Tunai, Bank, Kartu tersedia di database baru', async () => {
    expect((await db.assets.toCollection().sortBy('id')).map((a) => a.name)).toEqual(['Tunai', 'Bank', 'Kartu'])
  })

  it('import memetakan kolom Aset per nama, membuat yang belum ada, kosong → null', async () => {
    const old = await db.assets.filter((a) => a.name === 'Kartu').first()
    await archiveAsset(old!.id)
    await addAsset('Kartu')
    const r = await importTransactions([
      row({ assetName: 'tunai', note: 'a' }),
      row({ assetName: 'E-Wallet', note: 'b' }),
      row({ assetName: 'e-wallet', note: 'c' }),
      row({ assetName: 'KARTU', note: 'd' }),
      row({ assetName: '', note: 'e' }),
    ])
    expect(r.newAssets).toEqual(['E-Wallet'])
    const assets = await db.assets.toArray()
    const nameOf = (id: string | null) => assets.find((a) => a.id === id)?.name ?? null
    const tx = Object.fromEntries((await db.transactions.toArray()).map((t) => [t.note, t.assetId]))
    expect(nameOf(tx.a)).toBe('Tunai')
    expect(tx.b).toBe(tx.c)
    expect(tx.d).not.toBe(old!.id) // aset aktif diutamakan dari yang diarsipkan
    expect(tx.e).toBe(null)
    expect(assets.filter((a) => a.name.toLowerCase() === 'e-wallet')).toHaveLength(1)
  })
})

describe('upgrade database v2 → v3', () => {
  it('menambah aset default; transaksi lama assetId null dan tetap utuh', async () => {
    db.close()
    await Dexie.delete('my-finote')
    const old = new Dexie('my-finote')
    old.version(2).stores({ categories: 'id, type, dirty', transactions: 'id, date, dirty' })
    await old.open()
    await old.table('transactions').add({ id: 't1', type: 'expense', amount: 1, categoryId: 'c', date: '2026-12-01', note: '', createdAt: '', updatedAt: '', deletedAt: null, dirty: 0 })
    old.close()

    await db.open()
    expect((await db.assets.toArray()).map((a) => a.name).sort()).toEqual(['Bank', 'Kartu', 'Tunai'])
    expect(await db.transactions.get('t1')).toMatchObject({ amount: 1, assetId: null, dirty: 0 })
  })
})

describe('urutan kategori', () => {
  it('reorderCategories menyimpan urutan, hanya menandai yang berubah, dan byCategoryOrder mengikutinya', async () => {
    const a = await addCategory('A', 'expense')
    const b = await addCategory('B', 'expense')
    await db.categories.toCollection().modify({ dirty: 0 })
    await reorderCategories([b, a])
    const [first, second] = (await db.categories.where('id').anyOf(a, b).toArray()).sort(byCategoryOrder)
    expect([first.name, second.name]).toEqual(['B', 'A'])
    expect([first.dirty, second.dirty]).toEqual([1, 1])

    await db.categories.toCollection().modify({ dirty: 0 })
    await reorderCategories([b, a]) // tidak ada perubahan
    expect(await db.categories.where('dirty').equals(1).count()).toBe(0)
  })

  it('kategori tanpa sortOrder tampil setelah yang sudah diurutkan', async () => {
    const a = await addCategory('A', 'expense')
    await reorderCategories([a])
    await addCategory('Baru', 'expense')
    const names = (await db.categories.filter((c) => c.name === 'A' || c.name === 'Baru').toArray()).sort(byCategoryOrder).map((c) => c.name)
    expect(names).toEqual(['A', 'Baru'])
  })
})
