import type { Category, Transaction } from '../db'

export function summarize(txs: Transaction[]) {
  let income = 0
  let expense = 0
  for (const t of txs) {
    if (t.type === 'income') income += t.amount
    else expense += t.amount
  }
  return { income, expense, net: income - expense }
}

export interface CategoryTotal {
  categoryId: string
  name: string
  total: number
  pct: number
}

/** Total pengeluaran per kategori, terbesar dulu. pct dalam 0–100. */
export function expenseByCategory(txs: Transaction[], categories: Map<string, Category>): CategoryTotal[] {
  const totals = new Map<string, number>()
  let sum = 0
  for (const t of txs) {
    if (t.type !== 'expense') continue
    totals.set(t.categoryId, (totals.get(t.categoryId) ?? 0) + t.amount)
    sum += t.amount
  }
  return [...totals]
    .map(([categoryId, total]) => ({
      categoryId,
      name: categories.get(categoryId)?.name ?? 'Tanpa kategori',
      total,
      pct: sum ? (total / sum) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total)
}
