import { useEffect, type ReactNode } from 'react'
import { ArrowDownLeft, ArrowUpRight, ReceiptText, X } from 'lucide-react'
import type { Asset, Category, Transaction } from '../db'
import { useMonthTransactions } from '../hooks'
import { CategoryTile, MonthNav, SectionTitle } from '../components/common'
import { expenseByCategory, summarize } from '../lib/summary'
import { formatRupiah } from '../lib/money'
import { dayLabel, formatLocalDateTime } from '../lib/date'
import { Button } from '@/components/ui/button'

interface Props {
  month: string
  setMonth: (m: string) => void
  categories: Map<string, Category>
  assets: Map<string, Asset>
  onEdit: (t: Transaction) => void
  onAdd: () => void
  onSeeReport: () => void
  /** tanggal grup yang perlu di-scroll (setelah simpan transaksi) */
  scrollTo: string | null
  onScrolled: () => void
  /** id kategori untuk memfilter daftar transaksi (dari Laporan) */
  categoryFilter: string | null
  setCategoryFilter: (id: string | null) => void
}

export function Home({ month, setMonth, categories, assets, onEdit, onAdd, onSeeReport, scrollTo, onScrolled, categoryFilter, setCategoryFilter }: Props) {
  const txs = useMonthTransactions(month)

  // tunggu grup tanggalnya muncul (liveQuery) dan drawer selesai menutup, baru scroll
  useEffect(() => {
    const el = scrollTo && document.getElementById(`day-${scrollTo}`)
    if (!el) return
    const t = setTimeout(() => {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      onScrolled()
    }, 350)
    return () => clearTimeout(t)
  }, [scrollTo, txs]) // eslint-disable-line react-hooks/exhaustive-deps
  const { income, expense, net } = summarize(txs)
  const byCategory = expenseByCategory(txs, categories)

  const byDate = new Map<string, Transaction[]>()
  const listed = categoryFilter ? txs.filter((t) => t.categoryId === categoryFilter) : txs
  for (const t of [...listed].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))) {
    byDate.set(t.date, [...(byDate.get(t.date) ?? []), t])
  }

  return (
    <div className="flex flex-col gap-6 px-5 pt-4 pb-6">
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
              <li key={c.categoryId} className="snap-start">
                <button
                  onClick={() => setCategoryFilter(categoryFilter === c.categoryId ? null : c.categoryId)}
                  aria-pressed={categoryFilter === c.categoryId}
                  className={`flex min-w-40 items-center gap-3 rounded-2xl bg-card p-3 text-left shadow-card ${categoryFilter === c.categoryId ? 'ring-2 ring-primary ring-inset' : ''}`}
                >
                  <CategoryTile id={c.categoryId} name={c.name} />
                  <div className="min-w-0">
                    <p className="truncate text-sm text-muted-foreground">{c.name}</p>
                    <p className="text-[15px] font-semibold whitespace-nowrap">{formatRupiah(c.total)}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {categoryFilter && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-accent px-4 py-2.5 text-sm">
          <span className="truncate">
            Kategori: <span className="font-semibold">{categories.get(categoryFilter)?.name ?? 'Tanpa kategori'}</span>
          </span>
          <Button variant="ghost" size="sm" onClick={() => setCategoryFilter(null)} className="h-8 shrink-0 gap-1 px-2">
            <X className="size-4" /> Hapus filter
          </Button>
        </div>
      )}

      {listed.length === 0 ? (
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
            <section key={date} id={`day-${date}`} className="flex scroll-mt-4 flex-col gap-3">
              <SectionTitle action={<span className="text-sm text-muted-foreground">{formatRupiah(day)}</span>}>{dayLabel(date)}</SectionTitle>
              <ul className="divide-y divide-border rounded-2xl bg-card shadow-card">
                {items.map((t) => {
                  const cat = categories.get(t.categoryId)
                  const createdAtLabel = formatLocalDateTime(t.createdAt)
                  return (
                    <li key={t.id}>
                      <button onClick={() => onEdit(t)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
                        <CategoryTile id={t.categoryId} name={cat?.name ?? '?'} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{t.note || 'Tanpa catatan'}</p>
                          <p className="truncate text-sm text-muted-foreground">
                            {[t.assetId && assets.get(t.assetId)?.name, cat?.name ?? 'Tanpa kategori'].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className={`font-semibold whitespace-nowrap ${t.type === 'income' ? 'text-income' : ''}`}>
                            {t.type === 'income' ? '+' : '−'}
                            {formatRupiah(t.amount)}
                          </p>
                          {createdAtLabel && (
                            <time dateTime={t.createdAt} className="block text-xs/5 whitespace-nowrap text-muted-foreground">
                              {createdAtLabel}
                            </time>
                          )}
                        </div>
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
