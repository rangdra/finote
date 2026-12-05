import { useEffect, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { CalendarDays, Delete, Trash2, X } from 'lucide-react'
import { id } from 'react-day-picker/locale'
import { deleteTransaction, saveTransaction, type Asset, type Category, type Transaction, type TxType } from '../db'
import { applyKey, type KeypadKey } from '../lib/money'
import { todayISO } from '../lib/date'
import { categoryColor } from '../lib/categoryStyle'
import { Segmented } from './common'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ask } from './ConfirmDialog'

interface Props {
  /** undefined = tertutup, null = transaksi baru, objek = edit */
  editing: Transaction | null | undefined
  categories: Category[]
  assets: Asset[]
  onClose: () => void
  /** dipanggil setelah transaksi BARU tersimpan, dengan tanggalnya */
  onAdded: (date: string) => void
}

const LAST_ASSET = 'lastAssetId'

// baris kategori dengan mouse: roda vertikal → geser samping, tahan klik kiri lalu seret.
// Sentuhan (iPhone) tidak diubah: scroll native dan swipe drawer tetap jalan.
function mouseScroll(el: HTMLDivElement | null) {
  if (!el) return
  const onWheel = (e: WheelEvent) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
    const max = el.scrollWidth - el.clientWidth
    // di ujung baris, biarkan roda menggulir sheet seperti biasa
    if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max - 1)) return
    el.scrollLeft += e.deltaY
    e.preventDefault()
  }
  let startX = 0
  let startLeft = 0
  let dragged = false
  const onMove = (e: PointerEvent) => {
    const dx = e.clientX - startX
    if (Math.abs(dx) > 5) dragged = true
    if (dragged) el.scrollLeft = startLeft - dx
  }
  const onUp = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    e.stopPropagation() // jangan sampai vaul menganggap ini seret drawer
    startX = e.clientX
    startLeft = el.scrollLeft
    dragged = false
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }
  // seretan tidak boleh ikut memilih kategori di bawah kursor
  const onClick = (e: MouseEvent) => {
    if (dragged) e.stopPropagation(), e.preventDefault(), (dragged = false)
  }
  el.addEventListener('wheel', onWheel, { passive: false })
  el.addEventListener('pointerdown', onDown)
  el.addEventListener('click', onClick, true)
  return () => {
    onUp()
    el.removeEventListener('wheel', onWheel)
    el.removeEventListener('pointerdown', onDown)
    el.removeEventListener('click', onClick, true)
  }
}

const KEYS: KeypadKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'back']
const fmt = new Intl.NumberFormat('id-ID')
const dateFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
// tanggal disimpan 'YYYY-MM-DD' (lokal); Date dibuat dari komponen lokal agar tidak geser zona waktu
const fromISO = (s: string) => new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)))

export function TransactionSheet({ editing, categories, assets, onClose, onAdded }: Props) {
  const [type, setType] = useState<TxType>('expense')
  const [amount, setAmount] = useState(0)
  const [categoryId, setCategoryId] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [assetId, setAssetId] = useState('')
  const [dateOpen, setDateOpen] = useState(false)

  useEffect(() => {
    if (editing === undefined) return
    setType(editing?.type ?? 'expense')
    setAmount(editing?.amount ?? 0)
    setCategoryId(editing?.categoryId ?? '')
    setDate(editing?.date ?? todayISO())
    setNote(editing?.note ?? '')
    if (editing) setAssetId(editing.assetId ?? '')
    else {
      // transaksi baru: aset terakhir dipakai, kalau sudah tidak aktif → aset aktif pertama (Tunai)
      const active = assets.filter((a) => !a.archivedAt)
      const last = localStorage.getItem(LAST_ASSET)
      setAssetId(active.find((a) => a.id === last)?.id ?? active[0]?.id ?? '')
    }
  }, [editing]) // eslint-disable-line react-hooks/exhaustive-deps -- reset hanya saat sheet dibuka

  // kategori arsip tetap tampil kalau sedang dipakai transaksi yang diedit
  const options = categories.filter((c) => c.type === type && (!c.archivedAt || c.id === editing?.categoryId))
  const selected = categories.find((c) => c.id === categoryId)
  const assetOptions = assets.filter((a) => !a.archivedAt || a.id === editing?.assetId)
  // aset wajib untuk transaksi baru; transaksi lama tanpa aset boleh tetap kosong saat diedit
  const assetOk = !!assetId || (!!editing && editing.assetId === null)
  const canSave = amount > 0 && !!categoryId && !!date && assetOk

  function changeType(t: TxType) {
    setType(t)
    if (selected?.type !== t) setCategoryId('')
  }

  async function save() {
    if (!canSave) return
    await saveTransaction({ id: editing?.id, type, amount, categoryId, assetId: assetId || null, date, note: note.trim() })
    if (assetId) localStorage.setItem(LAST_ASSET, assetId)
    onClose()
    if (!editing) onAdded(date)
  }

  async function remove() {
    if (!editing) return
    const ok = await ask({
      title: 'Hapus transaksi?',
      message: `${selected?.name ?? 'Transaksi'} · Rp${fmt.format(editing.amount)} akan dihapus dari semua perangkat.`,
      confirmLabel: 'Hapus',
      tone: 'danger',
      icon: Trash2,
    })
    if (!ok) return
    await deleteTransaction(editing.id)
    onClose()
  }

  // keyboard fisik (browser desktop): angka, Backspace, Enter
  function onKeyDown(e: KeyboardEvent) {
    const t = e.target as HTMLElement
    if (t instanceof HTMLInputElement || t.closest('[role=combobox],[role=listbox]')) return
    if (/^[0-9]$/.test(e.key)) setAmount((a) => applyKey(a, e.key as KeypadKey))
    else if (e.key === 'Backspace') setAmount((a) => applyKey(a, 'back'))
    else if (e.key === 'Enter') save()
    else return
    e.preventDefault()
  }

  const typeLabel = type === 'income' ? 'Pemasukan' : 'Pengeluaran'
  const title = editing ? 'Edit transaksi' : 'Transaksi baru'

  return (
    // repositionInputs off: penyesuaian tinggi vaul saat keyboard iOS muncul memotong isi sheet; biarkan Safari yang menggeser
    <Drawer open={editing !== undefined} onOpenChange={(open) => !open && onClose()} repositionInputs={false}>
      <DrawerContent
        onKeyDown={onKeyDown}
        // fokus ke panel, bukan tombol pertama, agar tidak muncul cincin fokus saat dibuka
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          ;(e.currentTarget as HTMLElement).focus()
        }}
        className="mx-auto max-w-[480px] border-0 outline-none data-[vaul-drawer-direction=bottom]:max-h-[94dvh] data-[vaul-drawer-direction=bottom]:rounded-t-[28px] data-[vaul-drawer-direction=bottom]:border-t-0"
      >
        <DrawerHeader className="flex-row items-center justify-between px-5 pt-3 pb-0">
          <DrawerClose asChild>
            <Button variant="ghost" size="icon-lg" aria-label="Tutup" className="text-muted-foreground">
              <X className="size-5" />
            </Button>
          </DrawerClose>
          <DrawerTitle>{title}</DrawerTitle>
          {editing ? (
            <Button variant="ghost" size="icon-lg" onClick={remove} aria-label="Hapus transaksi" className="text-expense hover:text-expense">
              <Trash2 className="size-5" />
            </Button>
          ) : (
            <span className="size-10" />
          )}
        </DrawerHeader>
        <DrawerDescription className="sr-only">Isi nominal, kategori, aset, tanggal, dan catatan.</DrawerDescription>

        <div className="flex flex-col gap-4 overflow-y-auto px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <Segmented
            label="Jenis"
            value={type}
            onChange={changeType}
            options={[
              ['expense', 'Pengeluaran'],
              ['income', 'Pemasukan'],
            ]}
          />

          <div className="py-1 text-center" aria-live="polite">
            <p className="flex items-baseline justify-center gap-1.5">
              <span className="text-xl font-medium text-muted-foreground">Rp</span>
              <span className={`text-[44px] leading-none font-semibold tracking-tight break-all ${amount ? '' : 'text-muted-foreground'}`}>{fmt.format(amount)}</span>
            </p>
            <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
              {typeLabel}
              {selected ? ` · ${selected.name}` : ''}
            </p>
          </div>

          {options.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground">Belum ada kategori {typeLabel.toLowerCase()}. Tambahkan di tab Master.</p>
          ) : (
            <ToggleGroup
              type="single"
              spacing={2}
              value={categoryId}
              onValueChange={(v) => v && setCategoryId(v)}
              aria-label="Kategori"
              ref={mouseScroll}
              className="no-scrollbar -mx-5 w-auto shrink-0 select-none justify-start overflow-x-auto px-5 py-1"
            >
              {options.map((c) => (
                <ToggleGroupItem
                  key={c.id}
                  value={c.id}
                  className="h-9 shrink-0 gap-2 rounded-full bg-card pr-4 pl-2.5 text-foreground shadow-card hover:bg-card hover:text-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:shadow-none"
                >
                  <span
                    className="size-2.5 rounded-full bg-(--dot) in-data-[state=on]:bg-current"
                    style={{ '--dot': categoryColor(c.id) } as CSSProperties}
                    aria-hidden
                  />
                  {c.name}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}

          <div className="divide-y divide-border rounded-2xl bg-card shadow-card">
            <div className="flex items-center justify-between gap-4 px-4 py-2">
              <span id="asset-label" className="text-sm font-medium">
                Aset
              </span>
              <Select value={assetId || undefined} onValueChange={setAssetId}>
                <SelectTrigger
                  aria-labelledby="asset-label"
                  className="h-9 min-w-0 justify-end gap-1.5 border-0 bg-transparent px-2 shadow-none dark:bg-transparent dark:hover:bg-transparent"
                >
                  <SelectValue placeholder={assetOptions.length ? 'Pilih aset' : 'Belum ada aset'} />
                </SelectTrigger>
                <SelectContent position="popper" align="end" className="rounded-xl">
                  {assetOptions.map((a) => (
                    <SelectItem key={a.id} value={a.id} className="rounded-lg py-2">
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-2">
              <span id="date-label" className="text-sm font-medium">
                Tanggal
              </span>
              <Popover open={dateOpen} onOpenChange={setDateOpen}>
                <PopoverTrigger asChild>
                  <Button variant="ghost" aria-labelledby="date-label" className="h-9 gap-1.5 px-2 font-normal hover:bg-transparent">
                    {dateFmt.format(fromISO(date))}
                    <CalendarDays className="size-4 text-muted-foreground" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-auto rounded-2xl p-0">
                  <Calendar
                    mode="single"
                    locale={id}
                    selected={fromISO(date)}
                    defaultMonth={fromISO(date)}
                    required
                    onSelect={(d) => {
                      setDate(todayISO(d))
                      setDateOpen(false)
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <label className="flex items-center justify-between gap-4 px-4 py-2">
              <span className="text-sm font-medium">Catatan</span>
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Tambah catatan"
                className="h-9 min-w-0 flex-1 border-0 bg-transparent px-0 text-right shadow-none focus-visible:ring-0 dark:bg-transparent"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Keypad nominal">
            {KEYS.map((k) => (
              <Button
                key={k}
                type="button"
                variant="ghost"
                onClick={() => setAmount((a) => applyKey(a, k))}
                aria-label={k === 'back' ? 'Hapus digit' : k}
                className="h-13 rounded-2xl bg-card text-xl font-medium shadow-card hover:bg-card active:scale-95 active:bg-muted"
              >
                {k === 'back' ? <Delete className="size-6" /> : k}
              </Button>
            ))}
          </div>

          <Button
            size="xl"
            onClick={save}
            disabled={!canSave}
            className="disabled:bg-card disabled:text-muted-foreground disabled:opacity-100 disabled:shadow-card"
          >
            {amount <= 0 ? 'Masukkan nominal' : !categoryId ? 'Pilih kategori' : !assetOk ? 'Pilih aset' : 'Simpan'}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
