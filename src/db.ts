import Dexie, { type EntityTable } from 'dexie'
import { dedupeKey, type ParsedTx } from './lib/importRows'

export type TxType = 'income' | 'expense'

export interface Category {
  id: string
  name: string
  type: TxType
  /** urutan tampil dalam satu jenis; kosong = di akhir, urut createdAt */
  sortOrder?: number | null
  archivedAt: string | null
  createdAt: string
  updatedAt: string
  dirty: 0 | 1 // 1 = belum tersinkron
}

export interface Asset {
  id: string
  name: string
  archivedAt: string | null
  createdAt: string
  updatedAt: string
  dirty: 0 | 1
}

export interface Transaction {
  id: string
  type: TxType
  amount: number
  categoryId: string
  assetId: string | null // null = transaksi lama sebelum ada fitur aset
  date: string // YYYY-MM-DD lokal
  note: string
  createdAt: string
  updatedAt: string
  deletedAt: string | null // soft delete, agar hapus ikut tersinkron
  dirty: 0 | 1
}

export const db = new Dexie('my-finote') as Dexie & {
  categories: EntityTable<Category, 'id'>
  transactions: EntityTable<Transaction, 'id'>
  assets: EntityTable<Asset, 'id'>
}

db.version(1).stores({
  categories: 'id, type',
  transactions: 'id, date',
})

const DEFAULT_PREFIX = '00000000-0000-4000-8000-'
// timestamp kategori default sengaja paling tua: selalu kalah LWW dari rename di perangkat lain
const EPOCH = new Date(0).toISOString()

db.version(2)
  .stores({ categories: 'id, type, dirty', transactions: 'id, date, dirty' })
  .upgrade(async (tx) => {
    // data Fase 1 ikut diunggah saat login pertama
    await tx.table('transactions').toCollection().modify({ dirty: 1 })
    await tx.table('categories').toCollection().modify((c: Category) => {
      c.dirty = 1
      if (c.id.startsWith(DEFAULT_PREFIX) && c.createdAt === c.updatedAt) c.createdAt = c.updatedAt = EPOCH
    })
  })

// id tetap + timestamp EPOCH: perangkat kedua tidak membuat aset default ganda dan tidak menimpa rename
const defaultAssets = (): Asset[] =>
  ['Tunai', 'Bank', 'Kartu'].map((name, i) => ({
    id: '00000000-0000-4000-9000-' + String(i + 1).padStart(12, '0'),
    name,
    archivedAt: null,
    createdAt: EPOCH,
    updatedAt: EPOCH,
    dirty: 1,
  }))

db.version(3)
  .stores({ categories: 'id, type, dirty', transactions: 'id, date, dirty', assets: 'id, dirty' })
  .upgrade(async (tx) => {
    await tx.table('assets').bulkAdd(defaultAssets())
    await tx.table('transactions').toCollection().modify((t: Transaction) => void (t.assetId ??= null))
  })

// id tetap supaya perangkat kedua tidak membuat kategori default ganda saat sinkron
const DEFAULTS: [string, TxType][] = [
  ['Makan', 'expense'],
  ['Transport', 'expense'],
  ['Belanja', 'expense'],
  ['Tagihan', 'expense'],
  ['Lainnya', 'expense'],
  ['Gaji', 'income'],
  ['Bonus', 'income'],
  ['Lainnya', 'income'],
]

db.on('populate', (tx) => {
  tx.table('assets').bulkAdd(defaultAssets())
  tx.table('categories').bulkAdd(
    DEFAULTS.map(([name, type], i): Category => ({
      id: DEFAULT_PREFIX + String(i + 1).padStart(12, '0'),
      name,
      type,
      archivedAt: null,
      createdAt: EPOCH,
      updatedAt: EPOCH,
      dirty: 1,
    })),
  )
})

const now = () => new Date().toISOString()

// setiap perubahan lokal: updatedAt baru + dirty, supaya diunggah sinkron berikutnya
const touched = () => ({ updatedAt: now(), dirty: 1 as const })

export function saveTransaction(
  t: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'dirty'> & { id?: string },
) {
  if (t.id) return db.transactions.update(t.id, { ...t, ...touched() })
  const ts = now()
  return db.transactions.add({ ...t, id: crypto.randomUUID(), createdAt: ts, deletedAt: null, ...touched(), updatedAt: ts })
}

export const deleteTransaction = (id: string) => db.transactions.update(id, { deletedAt: now(), ...touched() })

export const activeTransactionCount = () => db.transactions.filter((t) => !t.deletedAt).count()

/** Hapus semua transaksi (soft delete → ikut terhapus di cloud & perangkat lain). Kategori tidak disentuh. */
export function clearAllTransactions() {
  const ts = now()
  return db.transactions.filter((t) => !t.deletedAt).modify({ deletedAt: ts, updatedAt: ts, dirty: 1 })
}

export function addCategory(name: string, type: TxType) {
  const ts = now()
  return db.categories.add({ id: crypto.randomUUID(), name, type, archivedAt: null, createdAt: ts, ...touched(), updatedAt: ts })
}

export const renameCategory = (id: string, name: string) => db.categories.update(id, { name, ...touched() })

export const archiveCategory = (id: string) => db.categories.update(id, { archivedAt: now(), ...touched() })

/** Urutan tampil kategori: sortOrder dulu, sisanya (kategori baru/import) di akhir menurut createdAt. */
export const byCategoryOrder = (a: Category, b: Category) =>
  (a.sortOrder ?? Infinity) - (b.sortOrder ?? Infinity) || a.createdAt.localeCompare(b.createdAt)

/** Simpan urutan baru (ids sesuai urutan tampil); hanya yang berubah ditandai belum tersinkron. */
export function reorderCategories(ids: string[]) {
  return db.transaction('rw', db.categories, async () => {
    for (const [i, id] of ids.entries()) {
      const c = await db.categories.get(id)
      if (c && c.sortOrder !== i) await db.categories.update(id, { sortOrder: i, ...touched() })
    }
  })
}

export function addAsset(name: string) {
  const ts = now()
  return db.assets.add({ id: crypto.randomUUID(), name, archivedAt: null, createdAt: ts, ...touched(), updatedAt: ts })
}

export const renameAsset = (id: string, name: string) => db.assets.update(id, { name, ...touched() })

export const archiveAsset = (id: string) => db.assets.update(id, { archivedAt: now(), ...touched() })

/**
 * Simpan hasil import. Kategori & aset dicocokkan per nama (tanpa beda huruf besar), dibuat jika belum ada.
 * Duplikat dihitung sebagai multiset: 2 baris identik di file vs 2 yang sudah ada → keduanya dilewati,
 * tapi 2 jajan identik di hari yang sama tetap masuk saat import pertama.
 */
export async function importTransactions(rows: ParsedTx[]) {
  return db.transaction('rw', db.categories, db.transactions, db.assets, async () => {
    const activeLast = <T extends { archivedAt: string | null }>(xs: T[]) => [...xs].sort((a, b) => Number(!a.archivedAt) - Number(!b.archivedAt))
    const cats = await db.categories.toArray()
    const catKey = (type: string, name: string) => `${type}|${name.toLowerCase()}`
    const byKey = new Map<string, Category>()
    for (const c of activeLast(cats)) byKey.set(catKey(c.type, c.name), c) // aktif menimpa arsip
    const assetByName = new Map<string, Asset>()
    for (const a of activeLast(await db.assets.toArray())) assetByName.set(a.name.toLowerCase(), a)
    const nameOf = new Map(cats.map((c) => [c.id, c.name]))

    const existing = new Map<string, number>()
    for (const t of await db.transactions.filter((t) => !t.deletedAt).toArray()) {
      const k = dedupeKey({ ...t, categoryName: nameOf.get(t.categoryId) ?? '' })
      existing.set(k, (existing.get(k) ?? 0) + 1)
    }

    const ts = now()
    const base = Date.now()
    const newCats: Category[] = []
    const newAssets: Asset[] = []
    const txs: Transaction[] = []
    let duplicates = 0
    rows.forEach((r, i) => {
      const k = dedupeKey(r)
      const left = existing.get(k) ?? 0
      if (left > 0) {
        existing.set(k, left - 1)
        duplicates++
        return
      }
      let cat = byKey.get(catKey(r.type, r.categoryName))
      if (!cat) {
        cat = { id: crypto.randomUUID(), name: r.categoryName, type: r.type, archivedAt: null, createdAt: ts, updatedAt: ts, dirty: 1 }
        byKey.set(catKey(r.type, r.categoryName), cat)
        newCats.push(cat)
      }
      let assetId: string | null = null
      if (r.assetName) {
        let asset = assetByName.get(r.assetName.toLowerCase())
        if (!asset) {
          asset = { id: crypto.randomUUID(), name: r.assetName, archivedAt: null, createdAt: ts, updatedAt: ts, dirty: 1 }
          assetByName.set(r.assetName.toLowerCase(), asset)
          newAssets.push(asset)
        }
        assetId = asset.id
      }
      // createdAt menurun mengikuti urutan file (terbaru dulu) agar urutan dalam satu hari terjaga
      const created = new Date(base - i).toISOString()
      txs.push({ id: crypto.randomUUID(), type: r.type, amount: r.amount, categoryId: cat.id, assetId, date: r.date, note: r.note, createdAt: created, updatedAt: created, deletedAt: null, dirty: 1 })
    })
    await db.categories.bulkAdd(newCats)
    await db.assets.bulkAdd(newAssets)
    await db.transactions.bulkAdd(txs)
    return { added: txs.length, duplicates, newCategories: newCats.map((c) => c.name), newAssets: newAssets.map((a) => a.name) }
  })
}
