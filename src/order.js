import { BOXES, METALS, PRODUCTS, SHOP } from './config.js'
import { WILAYAS } from './wilayas.js'

export const money = (n) => `${n} دج`
// كما تُكتب الأسعار في المتجر: 1300 دج = 130 ألف
export const inThousands = (n) => `${n / 10} ألف`

export const metalsOf = (product) => Object.keys(product.photos)

export const EMPTY_ORDER = {
  product: 'rings',
  metal: 'gold',
  box: 'standard',
  quantity: 1,
  name: '',
  phone: '',
  wilaya: '',
  address: '',
  note: '',
}

const arabicDigits = /[٠-٩]/g

/** يقبل 0553463885 و ‎+213 553 46 38 85 والأرقام العربية، ويعيد 0XXXXXXXXX أو null */
export function normalizePhone(input) {
  const digits = input
    .replace(arabicDigits, (d) => d.charCodeAt(0) - 0x660)
    .replace(/\D/g, '')
    .replace(/^(00)?213/, '')
    .replace(/^0/, '')
  return /^[567]\d{8}$/.test(digits) ? `0${digits}` : null
}

/** اختيار منتج قد يفرض لوناً، فنبقي اللون دائماً صالحاً */
export function withProduct(order, productId) {
  const metals = metalsOf(PRODUCTS.find((p) => p.id === productId))
  return {
    ...order,
    product: productId,
    metal: metals.includes(order.metal) ? order.metal : metals[0],
  }
}

export function summarize(order) {
  const product = PRODUCTS.find((p) => p.id === order.product)
  const box = BOXES.find((b) => b.id === order.box)
  const times = (price) => (price === null ? null : price * order.quantity)
  const productTotal = times(product.price)
  const boxTotal = times(box.price)
  const complete = productTotal !== null && boxTotal !== null
  return { product, box, productTotal, boxTotal, total: complete ? productTotal + boxTotal : null }
}

export function validate(order) {
  const errors = {}
  if (order.name.trim().length < 3) errors.name = 'اكتب الاسم الكامل.'
  if (!normalizePhone(order.phone)) errors.phone = 'اكتب رقماً من 10 أرقام يبدأ بـ 05 أو 06 أو 07.'
  if (!order.wilaya) errors.wilaya = 'اختر الولاية.'
  if (order.address.trim().length < 3) errors.address = 'اكتب البلدية والعنوان.'
  return errors
}

const TO_CONFIRM = 'يُؤكد'

export function orderMessage(order) {
  const { product, box, boxTotal, total } = summarize(order)
  const wilaya = WILAYAS.find((w) => w.code === order.wilaya)
  const boxPrice = boxTotal === null ? TO_CONFIRM : boxTotal === 0 ? 'داخلة في السعر' : `+${money(boxTotal)}`
  const note = order.note.trim()
  return [
    `طلب جديد من موقع ${SHOP.name}`,
    '',
    `المنتج: ${product.name} (${METALS[order.metal]})`,
    `الكمية: ${order.quantity}`,
    `العلبة: ${box.name} (${boxPrice})`,
    `المجموع دون التوصيل: ${total === null ? TO_CONFIRM : money(total)}`,
    '',
    `الاسم: ${order.name.trim()}`,
    `الهاتف: ${normalizePhone(order.phone)}`,
    `الولاية: ${wilaya.code} ${wilaya.name}`,
    `العنوان: ${order.address.trim()}`,
    ...(note ? [`ملاحظة: ${note}`] : []),
    '',
    'الدفع عند الاستلام',
  ].join('\n')
}

export const whatsappLink = (text) =>
  `https://wa.me/${SHOP.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`

export async function postOrder(endpoint, order) {
  const { product, box, total } = summarize(order)
  const response = await fetch(endpoint, {
    method: 'POST',
    // text/plain يتجنب طلب CORS المسبق الذي لا تدعمه Google Apps Script
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      ...order,
      phone: normalizePhone(order.phone),
      product: product.name,
      metal: METALS[order.metal],
      box: box.name,
      wilaya: WILAYAS.find((w) => w.code === order.wilaya).name,
      total,
      createdAt: new Date().toISOString(),
    }),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
}
