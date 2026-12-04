import type { ReactNode } from 'react'
import { ArrowDownLeft, ArrowUpRight, ReceiptText } from 'lucide-react'
import type { Asset, Category, Transaction } from '../db'
import { useMonthTransactions, usePendingCount } from '../hooks'
import { useSyncState } from '../sync'
import { CategoryTile, MonthNav, SectionTitle } from '../components/common'
import { expenseByCategory, summarize } from '../lib/summary'
import { formatRupiah } from '../lib/money'
import { dayLabel, timeAgo } from '../lib/date'
import { Button } from '@/components/ui/button'

interface Props {
  month: string
  setMonth: (m: string) => void
  categories: Map<string, Category>
  assets: Map<string, Asset>
  onEdit: (t: Transaction) => void
  onAdd: () => void
  onSeeReport: () => void
}

export function Home({ month, setMonth, categories, assets, onEdit, onAdd, onSeeReport }: Props) {
  const txs = useMonthTransactions(month)
  const { income, expense, net } = summarize(txs)
  const byCategory = expenseByCategory(txs, categories)
  const pending = usePendingCount()
  const { lastSync, syncing } = useSyncState()

  const byDate = new Map<string, Transaction[]>()
  for (const t of [...txs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))) {
    byDate.set(t.date, [...(byDate.get(t.date) ?? []), t])
  }

  const syncText = syncing
    ? 'Menyinkronkan…'
    : pending
      ? `${pending} belum tersinkron`
      : lastSync
        ? `Tersinkron ${timeAgo(lastSync)}`
        : 'Belum tersinkron'

  return (
    <div className="flex flex-col gap-6 px-5 pt-4 pb-6">
      <header className="flex items-center gap-3">
        <img src="/favicon.svg" alt="" className="size-10 rounded-xl" />
        <div>
          <p className="text-[20px] leading-tight font-bold tracking-tight text-primary">My Finote</p>
          <p className={`text-[11px] font-medium uppercase tracking-[0.08em] ${pending && !syncing ? 'text-pending' : 'text-muted-foreground'}`}>
            {syncText}
          </p>
        </div>
      </header>

      <section aria-label="Ringkasan bulan" className="rounded-3xl bg-primary p-5 text-white shadow-fab">
        <div className="-mx-2 -mt-1 flex justify-center">
          <MonthNav month={month} onChange={setMonth} tone="onBrand" />
        </div>
        <div className="mt-3 text-center">
          <p className="text-sm text-white/85">Selisih bulan ini</p>
          <p className="mt-1 text-[34px] leading-tight font-semibold tracking-tight break-all">{formatRupiah(net)}</p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Stat icon={<ArrowDownLeft className="size-3.5" />} label="Pemasukan" value={income} />
          <Stat icon={<ArrowUpRight className="size-3.5" />} label="Pengeluaran" value={expense} />
        </div>
      </section>

      {byCategory.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle
            action={
              <Button variant="link" onClick={onSeeReport} className="h-auto p-0">
                Lihat laporan
              </Button>
            }
          >
            Pengeluaran per kategori
          </SectionTitle>
          <ul className="no-scrollbar -mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-2">
            {byCategory.map((c) => (
              <li key={c.categoryId} className="flex min-w-40 snap-start items-center gap-3 rounded-2xl bg-card p-3 shadow-card">
                <CategoryTile id={c.categoryId} name={c.name} />
                <div className="min-w-0">
                  <p className="truncate text-sm text-muted-foreground">{c.name}</p>
                  <p className="text-[15px] font-semibold whitespace-nowrap">{formatRupiah(c.total)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {txs.length === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-2xl bg-card px-6 py-10 text-center shadow-card">
          <span className="grid size-12 place-items-center rounded-2xl bg-accent text-primary">
            <ReceiptText className="size-6" />
          </span>
          <div>
            <p className="font-semibold">Belum ada transaksi</p>
            <p className="mt-1 text-sm text-muted-foreground">Catatan bulan ini akan muncul di sini.</p>
          </div>
          <Button onClick={onAdd} className="mt-1 h-10 px-5">
            Catat transaksi
          </Button>
        </section>
      ) : (
        [...byDate].map(([date, items]) => {
          const day = summarize(items).net
          return (
            <section key={date} className="flex flex-col gap-3">
              <SectionTitle action={<span className="text-sm text-muted-foreground">{formatRupiah(day)}</span>}>{dayLabel(date)}</SectionTitle>
              <ul className="divide-y divide-border rounded-2xl bg-card shadow-card">
                {items.map((t) => {
                  const cat = categories.get(t.categoryId)
                  return (
                    <li key={t.id}>
                      <button onClick={() => onEdit(t)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
                        <CategoryTile id={t.categoryId} name={cat?.name ?? '?'} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{cat?.name ?? 'Tanpa kategori'}</p>
                          <p className="truncate text-sm text-muted-foreground">
                            {[t.assetId && assets.get(t.assetId)?.name, t.note].filter(Boolean).join(' · ') || (t.type === 'income' ? 'Pemasukan' : 'Pengeluaran')}
                          </p>
                        </div>
                        <p className={`font-semibold whitespace-nowrap ${t.type === 'income' ? 'text-income' : ''}`}>
                          {t.type === 'income' ? '+' : '−'}
                          {formatRupiah(t.amount)}
                        </p>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })
      )}
    </div>
  )
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: number }) {
  return (
    <div className="min-w-0 rounded-2xl bg-white/12 px-3.5 py-3">
      <p className="flex items-center gap-1.5 text-xs text-white/85">
        <span className="grid size-5 place-items-center rounded-full bg-white/20">{icon}</span>
        {label}
      </p>
      <p className="mt-1.5 truncate text-[15px] font-semibold">{formatRupiah(value)}</p>
    </div>
  )
}
