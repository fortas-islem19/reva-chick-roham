import { METALS, PRODUCTS, SHOW_COMING_SOON } from '../config.js'
import { metalsOf, money, whatsappLink } from '../order.js'
import { boxImage, photoOf } from '../photos.js'

const COLUMNS = 4
const SOON = [
  ['luxe', 'ajar'],
  ['standard', 'closed'],
  ['luxe', 'closed'],
  ['standard', 'ajar'],
]

export default function Collection({ metal, onPick }) {
  // الأماكن المحجوزة تكمل الصف الأخير، أو تفتح صفاً جديداً إذا امتلأ
  const used = PRODUCTS.reduce((sum, p) => sum + (p.wide ? 2 : 1), 0)
  const soon = SHOW_COMING_SOON ? SOON.slice(0, COLUMNS - (used % COLUMNS)) : []

  // على الهاتف عمودان فقط، فيكفي ما يكمل الصف
  const onPhone = used % 2 || 2

  return (
    <section className="collection" id="collection">
      <h2>اختر هديتها</h2>
      <div className="grid">
        {PRODUCTS.map((p) => {
          const shown = p.photos[metal] ? metal : metalsOf(p)[0]
          return (
            <article key={p.id} className={p.wide ? 'wide' : undefined}>
              <div className="photo"><img src={photoOf(p, shown)} alt={`${p.name}، ${METALS[shown]}`} loading="lazy" /></div>
              <h3>{p.name}</h3>
              <p>{p.detail}</p>
              <div className="buy">
                {p.price === null ? <span className="soft">السعر يُؤكد في واتساب</span> : <strong>{money(p.price)}</strong>}
                <button type="button" className="button" aria-label={`اطلب ${p.name}`} onClick={() => onPick(p.id)}>اطلب</button>
              </div>
              {p.id === 'rings' && <p className="soft">السعر مع العلبة العادية. الصورة في علبة Luxe.</p>}
            </article>
          )
        })}
        {soon.map(([kind, look], i) => (
          <div className={`soon ${kind}${i >= onPhone ? ' extra' : ''}`} key={kind + look}>
            <img src={boxImage(kind, look)} alt="" loading="lazy" />
            <span>قريباً</span>
          </div>
        ))}
      </div>
      {soon.length > 0 && (
        <p className="next">
          قطع جديدة في الطريق إلى المتجر.
          <a href={whatsappLink('سلام، أريد أن أعرف عند وصول القطع الجديدة.')} target="_blank" rel="noreferrer">أخبرني على واتساب عند وصولها</a>
        </p>
      )}
    </section>
  )
}
