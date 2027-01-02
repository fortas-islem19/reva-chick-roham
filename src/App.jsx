import { useEffect, useRef, useState } from 'react'
import { PRODUCTS, SHOP } from './config.js'
import { EMPTY_ORDER, inThousands, money, whatsappLink, withProduct } from './order.js'
import Collection from './components/Collection.jsx'
import OrderForm from './components/OrderForm.jsx'
import Stage from './components/Stage.jsx'
import logo from './assets/logo.webp'

const DRAFT_KEY = 'reva-order-draft'

const STEPS = [
  ['تملأ الطلب', 'المنتج والعلبة والكمية وعنوانك.'],
  ['ترسله في واتساب', 'الرسالة مكتوبة وجاهزة، تضغط إرسال فقط.'],
  ['نؤكد معك', 'السعر النهائي وسعر التوصيل إلى ولايتك.'],
  ['تدفع عند الاستلام', 'لا تدفع شيئاً قبل أن تصلك الهدية.'],
]

const FAQ = [
  ['هل توصلون إلى ولايتي؟', 'نعم، التوصيل متوفر إلى 58 ولاية. سعر التوصيل يختلف حسب الولاية ونؤكده لك قبل الإرسال.'],
  ['هل العلبة داخلة في السعر؟', 'العلبة العادية داخلة في السعر. علبة Luxe اختيارية وبسعر إضافي، تختارها من نموذج الطلب.'],
  ['هل أحتاج إلى دفع مسبق؟', 'لا. تدفع نقداً عند استلام الطلبية.'],
  ['كيف أتأكد أن طلبي وصل؟', `نتواصل معك على رقم هاتفك لتأكيد الطلب. ويمكنك مراسلتنا في أي وقت على واتساب ${SHOP.phoneDisplay}.`],
]

function loadDraft() {
  try {
    const draft = { ...EMPTY_ORDER, ...JSON.parse(sessionStorage.getItem(DRAFT_KEY)) }
    return PRODUCTS.some((p) => p.id === draft.product) ? withProduct(draft, draft.product) : EMPTY_ORDER
  } catch {
    return EMPTY_ORDER
  }
}

export default function App() {
  const [order, setOrder] = useState(loadDraft)
  const [metal, setMetal] = useState(order.metal)
  const [formVisible, setFormVisible] = useState(false)
  const [onStage, setOnStage] = useState(true)
  const formRef = useRef(null)
  const stageRef = useRef(null)
  const rings = PRODUCTS[0]

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(order))
    } catch {
      // التخزين غير متاح: الصفحة تعمل دون حفظ المسودة
    }
  }, [order])

  useEffect(() => {
    const form = new IntersectionObserver(([entry]) => setFormVisible(entry.isIntersecting))
    form.observe(formRef.current)
    // الترويسة شفافة ما دامت فوق المشهد
    const stage = new IntersectionObserver(([entry]) => setOnStage(entry.isIntersecting), { rootMargin: '-70px 0px -90% 0px' })
    stage.observe(stageRef.current)
    return () => {
      form.disconnect()
      stage.disconnect()
    }
  }, [])

  // الروابط المباشرة مثل ‎#order في الإعلانات: القسم لا يكون موجوداً قبل أن يرسمه React
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [])

  // اللون المختار في المشهد ينتقل إلى الطلب إن كان المنتج متوفراً به
  const chooseMetal = (value) => {
    setMetal(value)
    setOrder((o) => withProduct({ ...o, metal: value }, o.product))
  }

  const pick = (id) => {
    setOrder((o) => withProduct({ ...o, metal }, id))
    formRef.current.scrollIntoView()
  }

  const price = (
    <p className="price">
      <strong>{money(rings.price)}</strong>
      <span>{rings.name} بالعلبة العادية ({inThousands(rings.price)})</span>
    </p>
  )

  return (
    <>
      <header className={`top${onStage ? ' over' : ''}`}>
        <a href="#home" className="brand">
          <img src={logo} alt="" width="52" height="52" />
          <span lang="fr">{SHOP.name}</span>
        </a>
        <nav aria-label="أقسام الصفحة">
          <a href="#rings">الخواتم</a>
          <a href="#collection">المجموعة</a>
          <a href="#questions">أسئلة</a>
        </nav>
        <a className="call" href={whatsappLink()} target="_blank" rel="noreferrer">
          واتساب <bdi>{SHOP.phoneDisplay}</bdi>
        </a>
      </header>

      <main id="home">
        <div ref={stageRef}>
          <Stage
            metal={metal}
            onMetal={chooseMetal}
            hero={
              <>
                <h1>أربعة خواتم، وكل خاتم يقول لها حبيبتي</h1>
                <p>طقم خواتم يصلها في علبة هدية. تدفع عند الاستلام، ونوصل إلى 58 ولاية.</p>
                {price}
                <a className="button light" href="#order">اطلب الآن</a>
              </>
            }
            finale={
              <>
                <h2>نسائي الأربعة في قلب واحد</h2>
                <p>تلبسها معاً فوق بعضها، أو تختار كل يوم واحداً. هذا المشهد رسم توضيحي، والصور الحقيقية أسفله.</p>
                {price}
                <a className="button light" href="#order">جهّز علبتها</a>
              </>
            }
          />
        </div>

        <Collection metal={metal} onPick={pick} />

        <section className="order" id="order" ref={formRef}>
          <OrderForm order={order} setOrder={setOrder} setMetal={chooseMetal} />
        </section>

        <section className="questions" id="questions">
          <div>
            <h2>من الطلب إلى يدها</h2>
            <ol className="steps">
              {STEPS.map(([title, text]) => (
                <li key={title}>
                  <b>{title}</b>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2>قبل أن تطلب</h2>
            {FAQ.map(([q, a], i) => (
              <details key={q} open={i === 0}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
            <a className="button quiet" href={whatsappLink()} target="_blank" rel="noreferrer">اسألنا على واتساب</a>
          </div>
        </section>
      </main>

      <footer>
        <p className="motto" lang="fr" dir="ltr">{SHOP.tagline}</p>
        <div className="foot">
          <img src={logo} alt="شعار Réva Chic" width="96" height="96" />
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
        </div>
      </footer>

      <div className={`buy-bar${formVisible ? ' away' : ''}`} inert={formVisible}>
        <span><strong>{money(rings.price)}</strong>{rings.name} بالعلبة</span>
        <a className="button" href="#order">اطلب الآن</a>
      </div>
    </>
  )
}
