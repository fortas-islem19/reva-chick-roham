import assert from 'node:assert/strict'
import test from 'node:test'
import { EMPTY_ORDER, normalizePhone, orderMessage, summarize, validate, whatsappLink, withProduct } from '../src/order.js'
import { WILAYAS } from '../src/wilayas.js'

const order = { ...EMPTY_ORDER, name: 'أمينة ب', phone: '0553 46 38 85', wilaya: '16', address: 'باب الزوار' }

test('58 wilayas, in official order', () => {
  assert.equal(WILAYAS.length, 58)
  const name = (c) => WILAYAS.find((w) => w.code === c).name
  assert.deepEqual(['01', '16', '31', '48', '58'].map(name), ['أدرار', 'الجزائر', 'وهران', 'غليزان', 'المنيعة'])
})

test('phone formats', () => {
  for (const p of ['0553463885', '+213 553 46 38 85', '00213553463885', '٠٥٥٣٤٦٣٨٨٥', '553463885'])
    assert.equal(normalizePhone(p), '0553463885', p)
  for (const p of ['', '021456789', '055346388', '05534638855', '0853463885']) assert.equal(normalizePhone(p), null, p)
})

test('totals multiply by quantity and never guess an unknown price', () => {
  assert.equal(summarize({ ...order, quantity: 3 }).total, 3900)
  assert.equal(summarize({ ...order, box: 'luxe' }).total, null)
  assert.equal(summarize(withProduct(order, 'infinity')).total, null)
})

test('choosing a set keeps the metal valid', () => {
  assert.equal(withProduct(order, 'infinity').metal, 'silver')
  assert.equal(withProduct({ ...order, metal: 'silver' }, 'rings').metal, 'silver')
})

test('validation and message', () => {
  assert.deepEqual(Object.keys(validate(EMPTY_ORDER)), ['name', 'phone', 'wilaya', 'address'])
  assert.deepEqual(validate(order), {})
  const text = orderMessage({ ...order, quantity: 2, note: 'تغليف هدية' })
  for (const part of ['الخواتم الأربعة (ذهبي)', 'الكمية: 2', '2600 دج', '16 الجزائر', 'تغليف هدية']) assert.ok(text.includes(part), part)
  assert.equal(new URL(whatsappLink(text)).searchParams.get('text'), text)
})
