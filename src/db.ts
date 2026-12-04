import Dexie, { type EntityTable } from 'dexie'

export type TxType = 'income' | 'expense'

export interface Category {
  id: string
  name: string
  type: TxType
  archivedAt: string | null
  createdAt: string
  updatedAt: string
  dirty: 0 | 1 // 1 = belum tersinkron
}

export interface Transaction {
  id: string
  type: TxType
  amount: number
  categoryId: string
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

export function addCategory(name: string, type: TxType) {
  const ts = now()
  return db.categories.add({ id: crypto.randomUUID(), name, type, archivedAt: null, createdAt: ts, ...touched(), updatedAt: ts })
}

export const renameCategory = (id: string, name: string) => db.categories.update(id, { name, ...touched() })

export const archiveCategory = (id: string) => db.categories.update(id, { archivedAt: now(), ...touched() })
