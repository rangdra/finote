const fmt = new Intl.NumberFormat('id-ID')

/** 25000 → "Rp25.000", -25000 → "-Rp25.000" */
export function formatRupiah(n: number): string {
  return (n < 0 ? '-' : '') + 'Rp' + fmt.format(Math.abs(n))
}

export type KeypadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '000' | 'back'

/** Tombol keypad nominal: tambah digit di kanan, atau hapus digit terakhir. Maks 15 digit. */
export function applyKey(amount: number, key: KeypadKey): number {
  if (key === 'back') return Math.floor(amount / 10)
  const next = String(amount === 0 ? '' : amount) + key
  return next.length > 15 ? amount : Number(next)
}
