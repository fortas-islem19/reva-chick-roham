import { useEffect, useRef, useState } from 'react'
import { PRODUCTS, SHOP, METALS } from './config.js'
import { EMPTY_ORDER, inThousands, money, whatsappLink, withProduct } from './order.js'
import { Ring } from './components/Art.jsx'
import OrderForm from './components/OrderForm.jsx'
import hero from './assets/hero-silver.webp'
import logo from './assets/logo.webp'
import ringsGold from './assets/rings-gold.webp'
import ringsSilver from './assets/rings-silver.webp'
import setDuo from './assets/set-duo.webp'
import setInfinity from './assets/set-infinity.webp'

const DRAFT_KEY = 'reva-order-draft'

const PHOTOS = {
  rings: { gold: ringsGold, silver: ringsSilver },
  infinity: { silver: setInfinity },
  duo: { gold: setDuo },
}

const VOWS = [
  ['crown', 'أولاً، حبيبتي', 'خاتم التاج، قوس صغير من الأحجار'],
  ['oval', 'ثانياً، حبيبتي', 'خاتم الحجر البيضاوي، نجم الطقم'],
  ['open', 'ثالثاً، حبيبتي', 'الخاتم المفتوح، أحجار من الطرفين'],
  ['plain', 'رابعاً، حبيبتي', 'الحلقة السادة، لمعة هادئة تجمعهم'],
]

const FAQ = [
  ['متى أدفع؟', 'عند استلام الطلبية. لا نطلب أي دفع مسبق في هذه الصفحة.'],
  ['هل توصلون إلى ولايتي؟', 'نعم، التوصيل متوفر إلى 58 ولاية. سعر التوصيل يختلف حسب الولاية ونؤكده لك قبل الإرسال.'],
  ['هل العلبة داخلة في السعر؟', 'العلبة العادية داخلة في السعر. علبة Luxe اختيارية وبسعر إضافي، تختارها من نموذج الطلب.'],
  ['كيف أتأكد أن طلبي وصل؟', `نتواصل معك على رقم هاتفك لتأكيد الطلب. ويمكنك مراسلتنا في أي وقت على واتساب ${SHOP.phoneDisplay}.`],
]

function loadDraft() {
  try {
    return { ...EMPTY_ORDER, ...JSON.parse(sessionStorage.getItem(DRAFT_KEY)) }
  } catch {
    return EMPTY_ORDER
  }
}

export function MetalSwitch({ value, options, onChange, name }) {
  return (
    <div className="metals" role="radiogroup" aria-label="اللون">
      {options.map((metal) => (
        <label key={metal} className={`metal ${metal}`}>
          <input type="radio" name={name} checked={value === metal} onChange={() => onChange(metal)} />
          <span>{METALS[metal]}</span>
        </label>
      ))}
    </div>
  )
}

export default function App() {
  const [order, setOrder] = useState(loadDraft)
  const [formVisible, setFormVisible] = useState(false)
  const formRef = useRef(null)
  const rings = PRODUCTS[0]

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(order))
    } catch {
      // التخزين غير متاح: الصفحة تعمل دون حفظ المسودة
    }
  }, [order])

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setFormVisible(entry.isIntersecting))
    observer.observe(formRef.current)
    return () => observer.disconnect()
  }, [])

  // الروابط المباشرة مثل ‎#order في الإعلانات: القسم لا يكون موجوداً قبل أن يرسمه React
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [])

  const setMetal = (metal) => setOrder((o) => ({ ...o, metal }))
  // الخواتم متوفرة باللونين، أما القلادات فلونها ثابت
  const ringsMetal = order.metal

  const pick = (id) => {
    setOrder((o) => withProduct(o, id))
    formRef.current.scrollIntoView()
  }

  return (
    <>
      <header className="top">
        <a href="#home" className="brand">
          <img src={logo} alt="" width="52" height="52" />
          <span lang="fr">{SHOP.name}</span>
        </a>
        <nav aria-label="أقسام الصفحة">
          <a href="#rings">الخواتم</a>
          <a href="#sets">الأطقم</a>
          <a href="#questions">أسئلة</a>
        </nav>
        <a className="call" href={whatsappLink()} target="_blank" rel="noreferrer">
          واتساب <bdi>{SHOP.phoneDisplay}</bdi>
        </a>
      </header>

      <main id="home">
        <section className="hero">
          <div className="hero-photo">
            <img src={hero} alt="علبة حمراء مفتوحة فيها قلادة إنفينيتي فضية وخواتم مرصّعة" width="720" height="1280" fetchPriority="high" />
          </div>
          <div className="hero-text">
            <h1>أربعة خواتم، وكل خاتم يقول لها حبيبتي</h1>
            <div className="hero-offer">
              <p>أطقم خواتم وقلادات تصلها في علبة هدية. تدفع عند الاستلام، ونوصل إلى 58 ولاية.</p>
              <p className="price">
                <strong>{money(rings.price)}</strong>
                <span>الخواتم الأربعة بالعلبة العادية ({inThousands(rings.price)})</span>
              </p>
              <a className="button light" href="#order">اطلب الآن</a>
            </div>
          </div>
        </section>

        <section className="vows" id="rings">
          <div className="vows-head">
            <h2>نسائي الأربعة في قلب واحد</h2>
            <p>يهديها العلبة ويقولها لها أربع مرات. تلبسها معاً فوق بعضها، أو تختار كل يوم واحداً.</p>
            <MetalSwitch name="vow-metal" value={ringsMetal} options={rings.metals} onChange={(m) => setOrder((o) => ({ ...withProduct(o, 'rings'), metal: m }))} />
          </div>
          <ol>
            {VOWS.map(([kind, line, text]) => (
              <li key={kind}>
                <div className="slot"><Ring kind={kind} metal={ringsMetal} /></div>
                <div>
                  <h3>{line}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="sets" id="sets">
          <h2>اختر هديتها</h2>
          <div className="set-grid">
            {PRODUCTS.map((p) => {
              const metal = p.metals.includes(order.metal) ? order.metal : p.metals[0]
              return (
                <article key={p.id} className={p.id}>
                  <img src={PHOTOS[p.id][metal]} alt={`${p.name}، ${METALS[metal]}`} loading="lazy" />
                  <div className="set-name">
                    <h3>{p.name}</h3>
                    {p.price !== null && <strong>{money(p.price)}</strong>}
                  </div>
                  <p>{p.detail}</p>
                  <p className="soft">
                    {p.price === null ? 'السعر يُؤكد لك في واتساب قبل الإرسال.' : 'السعر مع العلبة العادية. الصورة في علبة Luxe.'}
                  </p>
                  <button type="button" className="button" onClick={() => pick(p.id)}>اطلب {p.name}</button>
                </article>
              )
            })}
          </div>
        </section>

        <section className="order" id="order" ref={formRef}>
          <OrderForm order={order} setOrder={setOrder} setMetal={setMetal} photos={PHOTOS} />
        </section>

        <section className="questions" id="questions">
          <div>
            <h2>قبل أن تطلب</h2>
            <p>لم تجد جوابك؟ اكتب لنا على واتساب.</p>
            <a className="button" href={whatsappLink()} target="_blank" rel="noreferrer">راسلنا على واتساب</a>
          </div>
          <div>
            {FAQ.map(([q, a], i) => (
              <details key={q} open={i === 0}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer>
        <div className="foot-brand">
          <img src={logo} alt="شعار Réva Chic" width="96" height="96" />
          <p lang="fr" dir="ltr">{SHOP.tagline}</p>
        </div>
        <div>
          <h2>شاهدها في الفيديو</h2>
          <ul>
            <li><a href={SHOP.instagram} target="_blank" rel="noreferrer">إنستغرام <bdi>@reva_chic</bdi></a></li>
            <li><a href={SHOP.tiktok} target="_blank" rel="noreferrer">تيك توك <bdi>@rva.chic</bdi></a></li>
            {SHOP.videos.map((v) => (
              <li key={v.url}><a href={v.url} target="_blank" rel="noreferrer">{v.title}</a></li>
            ))}
            {SHOP.facebook && <li><a href={SHOP.facebook} target="_blank" rel="noreferrer">فايسبوك</a></li>}
          </ul>
        </div>
        <div>
          <h2>تواصل معنا</h2>
          <ul>
            <li><a href={whatsappLink()} target="_blank" rel="noreferrer">واتساب <bdi>{SHOP.phoneDisplay}</bdi></a></li>
            <li>{SHOP.city}</li>
            <li>توصيل إلى 58 ولاية</li>
          </ul>
        </div>
      </footer>

      <div className={`buy-bar${formVisible ? ' away' : ''}`} inert={formVisible}>
        <span><strong>{money(rings.price)}</strong>{rings.name} بالعلبة</span>
        <a className="button" href="#order">اطلب الآن</a>
      </div>
    </>
  )
}
