// صور المنتجات تُقرأ من المجلد مباشرة، فيكفي ذكر اسم الملف في config.js
const files = import.meta.glob('./assets/products/*', { eager: true, query: '?url', import: 'default' })
const boxes = import.meta.glob('./assets/box/*.webp', { eager: true, query: '?url', import: 'default' })

export function photoOf(product, metal) {
  const name = product.photos[metal] ?? Object.values(product.photos)[0]
  const url = files[`./assets/products/${name}`]
  if (!url) throw new Error(`صورة غير موجودة في src/assets/products: ${name}`)
  return url
}

export const boxImage = (kind, look) => boxes[`./assets/box/${kind}-${look}.webp`]
