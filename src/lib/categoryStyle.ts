// Kategori tidak punya ikon/warna tersimpan: warna diturunkan dari id (stabil), label dari inisial nama.
const PALETTE = ['#ea580c', '#e11d48', '#7c3aed', '#0284c7', '#059669', '#d97706', '#db2777', '#0d9488']

export function categoryColor(id: string): string {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[h % PALETTE.length]
}

/** Warna berdasarkan peringkat, untuk grafik: irisan yang bersebelahan tidak pernah sama (hash id bisa bentrok). */
export const rankColor = (i: number) => PALETTE[i % PALETTE.length]

/** "Makan" → "MA", "Uang Saku" → "US" */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const s = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '?').slice(0, 2)
  return s.toUpperCase()
}
