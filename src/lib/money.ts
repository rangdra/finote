const fmt = new Intl.NumberFormat('id-ID')

/** 25000 → "Rp25.000", -25000 → "-Rp25.000" */
export function formatRupiah(n: number): string {
  return (n < 0 ? '-' : '') + 'Rp' + fmt.format(Math.abs(n))
}

/** 25000 → "25.000", 0 → "" (untuk isi input) */
export function formatAmountInput(n: number): string {
  return n > 0 ? fmt.format(n) : ''
}

/** Ambil angka dari teks bebas: "Rp 25.000" → 25000. Maks 15 digit agar tetap aman sebagai Number. */
export function parseAmount(s: string): number {
  const digits = s.replace(/\D/g, '').slice(0, 15)
  return digits ? Number(digits) : 0
}
