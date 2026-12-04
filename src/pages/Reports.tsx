import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import type { Category } from '../db'
import { useMonthTransactions } from '../hooks'
import { CategoryTile, MonthNav, SectionTitle } from '../components/common'
import { expenseByCategory, summarize } from '../lib/summary'
import { formatRupiah } from '../lib/money'
import { categoryColor } from '../lib/categoryStyle'

export function Reports({ month, setMonth, categories }: { month: string; setMonth: (m: string) => void; categories: Map<string, Category> }) {
  const txs = useMonthTransactions(month)
  const { income, expense } = summarize(txs)
  const rows = expenseByCategory(txs, categories)

  return (
    <div className="flex flex-col gap-6 px-5 pt-4 pb-6">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-[22px] font-bold tracking-tight">Laporan</h1>
        <MonthNav month={month} onChange={setMonth} />
      </header>

      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">Pemasukan</p>
          <p className="mt-1 truncate font-semibold text-income">{formatRupiah(income)}</p>
        </div>
        <div className="rounded-2xl bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">Pengeluaran</p>
          <p className="mt-1 truncate font-semibold text-expense">{formatRupiah(expense)}</p>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Pengeluaran per kategori</SectionTitle>
        {rows.length === 0 ? (
          <p className="rounded-2xl bg-card px-6 py-10 text-center text-sm text-muted-foreground shadow-card">Belum ada pengeluaran bulan ini.</p>
        ) : (
          <div className="rounded-2xl bg-card shadow-card">
            <div className="relative h-60" aria-hidden>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={rows}
                    dataKey="total"
                    nameKey="name"
                    innerRadius="68%"
                    outerRadius="92%"
                    paddingAngle={rows.length > 1 ? 2 : 0}
                    cornerRadius={6}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {rows.map((r) => (
                      <Cell key={r.categoryId} fill={categoryColor(r.categoryId)} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                <p className="text-xs text-muted-foreground">Total</p>
                <p className="font-semibold">{formatRupiah(expense)}</p>
              </div>
            </div>
            <ul className="divide-y divide-border border-t border-border">
              {rows.map((r) => (
                <li key={r.categoryId} className="flex items-center gap-3 px-4 py-3">
                  <CategoryTile id={r.categoryId} name={r.name} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate font-medium">{r.name}</p>
                      <p className="font-semibold whitespace-nowrap">{formatRupiah(r.total)}</p>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full" style={{ width: `${r.pct}%`, background: categoryColor(r.categoryId) }} />
                      </div>
                      <span className="w-9 text-right text-xs text-muted-foreground">{Math.round(r.pct)}%</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  )
}
