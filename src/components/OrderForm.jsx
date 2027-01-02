import { useEffect, useRef, useState } from 'react'
import { BOXES, MAX_QUANTITY, METALS, PRODUCTS, SHOP } from '../config.js'
import { EMPTY_ORDER, inThousands, metalsOf, money, orderMessage, postOrder, summarize, validate, whatsappLink, withProduct } from '../order.js'
import { WILAYAS } from '../wilayas.js'
import { boxImage, photoOf } from '../photos.js'
import MetalSwitch from './MetalSwitch.jsx'

const ENDPOINT = import.meta.env.VITE_ORDER_ENDPOINT

function Clasp() {
  return (
    <svg className="clasp" viewBox="0 0 64 34" aria-hidden="true">
      <path d="M8 10L18 17L24 6L32 15L40 6L46 17L56 10L51 30H13Z" fill="#d9a63d" />
      <path d="M8 10L18 17L24 6L32 15V30H13Z" fill="#f3d27b" />
      <path d="M13 26H51L50 32H14Z" fill="#a87620" />
      {[8, 24, 40, 56].map((x, i) => <circle key={x} cx={x} cy={i % 3 ? 5 : 9} r="3" fill="#fbe7a8" />)}
    </svg>
  )
}

function Field({ id, label, error, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        name: id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
      })}
      {error ? <p className="error" id={`${id}-error`}>{error}</p> : hint && <p className="soft" id={`${id}-hint`}>{hint}</p>}
    </div>
  )
}

function Sent({ result, onReset }) {
  const heading = useRef(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => heading.current.focus(), [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.message)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="sent" role="status">
      <h2 ref={heading} tabIndex={-1}>{result.viaWhatsapp ? 'بقيت خطوة واحدة' : 'وصلنا طلبك، شكراً'}</h2>
      {result.viaWhatsapp ? (
        <>
          <p>افتح واتساب واضغط إرسال. طلبك مكتوب وجاهز، ولا يصلنا إلا بعد إرسال الرسالة.</p>
          <pre>{result.message}</pre>
          <div className="row">
            <a className="button" href={whatsappLink(result.message)} target="_blank" rel="noreferrer">افتح واتساب وأرسل الطلب</a>
            <button type="button" className="button quiet" onClick={copy}>{copied ? 'تم النسخ' : 'انسخ نص الطلب'}</button>
          </div>
          <p className="soft">لم يفتح واتساب؟ انسخ النص وأرسله إلى <bdi>{SHOP.phoneDisplay}</bdi>.</p>
        </>
      ) : (
        <p>سنتصل بك لتأكيد الطلب وسعر التوصيل قبل الإرسال.</p>
      )}
      <button type="button" className="link" onClick={onReset}>طلب جديد</button>
    </div>
  )
}

export default function OrderForm({ order, setOrder, setMetal }) {
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle')
  const [result, setResult] = useState(null)
  const form = useRef(null)
  const { product, box, productTotal, boxTotal, total } = summarize(order)

  const set = (key, value) => {
    setOrder((o) => ({ ...o, [key]: value }))
    setErrors(({ [key]: _, ...rest }) => rest)
  }
  const bind = (key) => ({ value: order[key], onChange: (e) => set(key, e.target.value) })

  const submit = async (event) => {
    event.preventDefault()
    const found = validate(order)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) return form.current.elements[first].focus()

    const message = orderMessage(order)
    if (!ENDPOINT) {
      window.open(whatsappLink(message), '_blank', 'noopener')
      return setResult({ message, viaWhatsapp: true })
    }
    setStatus('sending')
    try {
      await postOrder(ENDPOINT, order)
      setStatus('idle')
      setResult({ message, viaWhatsapp: false })
    } catch {
      setStatus('failed')
    }
  }

  const reset = () => {
    setOrder(EMPTY_ORDER)
    setResult(null)
  }

  if (result) return <div className="panel"><Clasp /><Sent result={result} onReset={reset} /></div>

  return (
    <form className="panel" ref={form} onSubmit={submit} noValidate>
      <Clasp />
      <div className="form-main">
        <h2>جهّز علبتها</h2>

        <fieldset>
          <legend>المنتج</legend>
          <div className="choices products">
            {PRODUCTS.map((p) => (
              <label key={p.id} className="choice">
                <input type="radio" name="product" value={p.id} checked={order.product === p.id} onChange={() => setOrder((o) => withProduct(o, p.id))} />
                <img src={photoOf(p, order.metal)} alt="" />
                <span><b>{p.name}</b><small>{p.price === null ? 'السعر يُؤكد' : money(p.price)}</small></span>
              </label>
            ))}
          </div>
          {metalsOf(product).length > 1 && <MetalSwitch name="metal" value={order.metal} options={metalsOf(product)} onChange={setMetal} />}
        </fieldset>

        <fieldset>
          <legend>نوع العلبة</legend>
          <div className="choices boxes">
            {BOXES.map((b) => (
              <label key={b.id} className="choice">
                <input type="radio" name="box" value={b.id} checked={order.box === b.id} onChange={() => set('box', b.id)} />
                <img src={boxImage(b.id, order.metal)} alt="" />
                <span>
                  <b>{b.name}</b>
                  <small>{b.detail}</small>
                  {b.price !== 0 && <small className="extra">{b.price === null ? 'بسعر إضافي' : `+${money(b.price)}`}</small>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>الكمية</legend>
          <div className="stepper">
            <button type="button" aria-label="أنقص واحداً" disabled={order.quantity <= 1} onClick={() => set('quantity', order.quantity - 1)}>−</button>
            <output aria-live="polite">{order.quantity}</output>
            <button type="button" aria-label="زد واحداً" disabled={order.quantity >= MAX_QUANTITY} onClick={() => set('quantity', order.quantity + 1)}>+</button>
          </div>
        </fieldset>

        <fieldset className="details">
          <legend>معلومات التوصيل</legend>
          <Field id="name" label="الاسم الكامل" error={errors.name}>
            {(props) => <input {...props} {...bind('name')} autoComplete="name" />}
          </Field>
          <Field id="phone" label="رقم الهاتف" error={errors.phone}>
            {(props) => <input {...props} {...bind('phone')} type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="05 00 00 00 00" />}
          </Field>
          <Field id="wilaya" label="الولاية" error={errors.wilaya}>
            {(props) => (
              <select {...props} {...bind('wilaya')}>
                <option value="">اختر ولايتك</option>
                {WILAYAS.map((w) => <option key={w.code} value={w.code}>{w.code} {w.name}</option>)}
              </select>
            )}
          </Field>
          <Field id="address" label="البلدية والعنوان" error={errors.address}>
            {(props) => <input {...props} {...bind('address')} autoComplete="street-address" />}
          </Field>
          <Field id="note" label="ملاحظة (اختياري)">
            {(props) => <textarea {...props} {...bind('note')} rows="2" />}
          </Field>
        </fieldset>
      </div>

      <aside className="summary">
        <h3>طلبك</h3>
        <img key={order.box + order.metal} src={boxImage(order.box, order.metal)} alt={`${box.name}، خواتم بلون ${METALS[order.metal]}`} />
        <dl>
          <div><dt>{product.name}، {METALS[order.metal]}{order.quantity > 1 && <> <bdi>× {order.quantity}</bdi></>}</dt><dd>{productTotal === null ? 'يُؤكد' : money(productTotal)}</dd></div>
          <div><dt>{box.name}</dt><dd>{boxTotal === null ? 'يُؤكد' : boxTotal === 0 ? 'داخلة في السعر' : money(boxTotal)}</dd></div>
          <div><dt>التوصيل</dt><dd>حسب الولاية</dd></div>
          <div className="total">
            <dt>المجموع دون التوصيل</dt>
            <dd>{total === null ? 'يُؤكد في واتساب' : <>{money(total)} <small>({inThousands(total)})</small></>}</dd>
          </div>
        </dl>
        <button className="button" disabled={status === 'sending'}>{status === 'sending' ? 'جارٍ الإرسال' : ENDPOINT ? 'أكّد الطلب' : 'أرسل الطلب عبر واتساب'}</button>
        {status === 'failed' && (
          <p className="error" role="alert">
            لم يصلنا الطلب. حاول مرة أخرى أو <a href={whatsappLink(orderMessage(order))} target="_blank" rel="noreferrer">أرسله عبر واتساب</a>.
          </p>
        )}
        <p className="soft">الدفع نقداً عند الاستلام. نؤكد معك السعر النهائي قبل إرسال الطلبية.</p>
      </aside>
    </form>
  )
}
