import Dexie, { type EntityTable } from 'dexie'

export type TxType = 'income' | 'expense'

export interface Category {
  id: string
  name: string
  type: TxType
  archivedAt: string | null
  createdAt: string
  updatedAt: string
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
  deletedAt: string | null // soft delete, dibutuhkan sinkron Fase 2
}

export const db = new Dexie('my-finote') as Dexie & {
  categories: EntityTable<Category, 'id'>
  transactions: EntityTable<Transaction, 'id'>
}

db.version(1).stores({
  categories: 'id, type',
  transactions: 'id, date',
})

// id tetap supaya perangkat kedua tidak membuat kategori default ganda saat sinkron (Fase 2)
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
  const now = new Date().toISOString()
  tx.table('categories').bulkAdd(
    DEFAULTS.map(([name, type], i) => ({
      id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
      name,
      type,
      archivedAt: null,
      createdAt: now,
      updatedAt: now,
    })),
  )
})

const now = () => new Date().toISOString()

export function saveTransaction(t: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'> & { id?: string }) {
  if (t.id) return db.transactions.update(t.id, { ...t, updatedAt: now() })
  const ts = now()
  return db.transactions.add({ ...t, id: crypto.randomUUID(), createdAt: ts, updatedAt: ts, deletedAt: null })
}

export const deleteTransaction = (id: string) => db.transactions.update(id, { deletedAt: now(), updatedAt: now() })

export function addCategory(name: string, type: TxType) {
  const ts = now()
  return db.categories.add({ id: crypto.randomUUID(), name, type, archivedAt: null, createdAt: ts, updatedAt: ts })
}

export const renameCategory = (id: string, name: string) => db.categories.update(id, { name, updatedAt: now() })

export const archiveCategory = (id: string) => db.categories.update(id, { archivedAt: now(), updatedAt: now() })
