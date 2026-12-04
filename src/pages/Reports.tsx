import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import type { Category } from '../db'
import { useMonthTransactions } from '../hooks'
import { MonthNav } from '../components/MonthNav'
import { expenseByCategory, summarize } from '../lib/summary'
import { formatRupiah } from '../lib/money'

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#84cc16']

export function Reports({ month, setMonth, categories }: { month: string; setMonth: (m: string) => void; categories: Map<string, Category> }) {
  const txs = useMonthTransactions(month)
  const { income, expense } = summarize(txs)
  const rows = expenseByCategory(txs, categories)
  const color = (i: number) => COLORS[i % COLORS.length]

  return (
    <div className="flex flex-col gap-4 p-4">
      <MonthNav month={month} onChange={setMonth} />

      <section className="grid grid-cols-2 gap-2 rounded-2xl bg-zinc-100 p-4 text-center dark:bg-zinc-900">
        <div>
          <div className="text-xs text-zinc-500">Pemasukan</div>
          <div className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">{formatRupiah(income)}</div>
        </div>
        <div>
          <div className="text-xs text-zinc-500">Pengeluaran</div>
          <div className="font-semibold tabular-nums text-red-500">{formatRupiah(expense)}</div>
        </div>
      </section>

      <h2 className="font-semibold">Pengeluaran per kategori</h2>
      {rows.length === 0 ? (
        <p className="py-12 text-center text-zinc-500">Belum ada pengeluaran bulan ini.</p>
      ) : (
        <>
          <div className="h-56" aria-hidden>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={rows} dataKey="total" nameKey="name" innerRadius="60%" outerRadius="90%" stroke="none" isAnimationActive={false}>
                  {rows.map((r, i) => (
                    <Cell key={r.categoryId} fill={color(i)} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="divide-y divide-zinc-100 rounded-2xl bg-zinc-50 dark:divide-zinc-800 dark:bg-zinc-900">
            {rows.map((r, i) => (
              <li key={r.categoryId} className="flex items-center gap-3 px-4 py-3">
                <span className="size-3 shrink-0 rounded-full" style={{ background: color(i) }} />
                <span className="flex-1">{r.name}</span>
                <span className="text-sm text-zinc-500 tabular-nums">{Math.round(r.pct)}%</span>
                <span className="w-32 text-right font-semibold tabular-nums">{formatRupiah(r.total)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
