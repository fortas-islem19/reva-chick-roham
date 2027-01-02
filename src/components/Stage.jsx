import { useEffect, useRef, useState } from 'react'
import { boxImage } from '../photos.js'
import MetalSwitch from './MetalSwitch.jsx'

const VOWS = [
  ['أولاً، حبيبتي', 'خاتم التاج، قوس من الأحجار يحضن الخاتم الكبير'],
  ['ثانياً، حبيبتي', 'خاتم الحجر البيضاوي، نجم الطقم'],
  ['ثالثاً، حبيبتي', 'الخاتم المفتوح، أحجار من الطرفين'],
  ['رابعاً، حبيبتي', 'الحلقة السادة، لمعة هادئة تجمعهم'],
]

const easeOpen = (t) => 1 - (1 - t) ** 3 * (1 + 0.6 * t)

/** مشهد العلبة الثلاثي الأبعاد. إن تعذّر تشغيله تظهر صورة ثابتة للعلبة نفسها. */
export default function Stage({ metal, onMetal, hero, finale }) {
  const section = useRef(null)
  const holder = useRef(null)
  const canvas = useRef(null)
  const stage = useRef(null)
  const panels = useRef([])
  const metalNow = useRef(metal)
  const [mode, setMode] = useState('loading') // loading | live | image

  useEffect(() => {
    metalNow.current = metal
    stage.current?.setMetal(metal)
  }, [metal])

  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let visible = false
    let stopped = false
    let opened = calm ? 1 : 0
    let last = 0
    let clock = 0
    let slow = []

    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }
    const giveUp = () => {
      stopped = true
      stop()
      stage.current?.dispose()
      stage.current = null
      setMode('image')
    }

    const readScroll = () => {
      // التقدّم = موضع منتصف الشاشة بين مراكز اللوحات
      const middle = innerHeight / 2
      const centers = panels.current.map((p) => {
        const r = p.getBoundingClientRect()
        return r.top + r.height / 2
      })
      let s = 0
      for (let i = 0; i < centers.length - 1; i++)
        if (middle >= centers[i]) s = i + Math.min(1, (middle - centers[i]) / (centers[i + 1] - centers[i]))
      stage.current?.setProgress(s)
      panels.current.forEach((p, i) => {
        const fade = 1 - Math.max(0, Math.min(1, (Math.abs(s - i) - 0.22) / 0.33))
        p.style.setProperty('--fade', fade.toFixed(3))
      })
    }

    const tick = (now) => {
      frame = requestAnimationFrame(tick)
      const delta = Math.min(0.05, (now - last) / 1000 || 0.016)
      slow.push(now - last)
      last = now
      clock += delta
      if (opened < 1) {
        opened = Math.min(1, Math.max(0, clock - 0.4) / 2.1)
        stage.current.setLid(easeOpen(opened))
      }
      readScroll()
      stage.current.render(clock, delta)

      // الأجهزة الضعيفة: نخفّض الدقة، وإن لم يكفِ نعرض الصورة
      if (slow.length === 45) {
        const typical = slow.sort((a, b) => a - b)[22]
        slow = []
        const ratio = stage.current.ratio
        if (typical > 27 && ratio > 0.8) resize(Math.max(0.8, ratio * 0.75))
        else if (typical > 90) giveUp()
      }
    }

    const resize = (ratio) => {
      const { clientWidth: w, clientHeight: h } = holder.current
      const limit = w < 760 ? 1.75 : 2
      stage.current?.resize(w, h, ratio ?? Math.min(devicePixelRatio, limit))
    }

    const play = () => {
      if (stopped || !stage.current || !visible || document.hidden) return stop()
      if (!frame) {
        last = performance.now()
        slow = []
        frame = requestAnimationFrame(tick)
      }
    }

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      play()
    })
    const sized = new ResizeObserver(() => resize())
    const move = (e) => e.pointerType === 'mouse' && stage.current?.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1)
    const lost = (e) => {
      e.preventDefault()
      giveUp()
    }

    const node = canvas.current
    node.addEventListener('webglcontextlost', lost)
    document.addEventListener('visibilitychange', play)
    addEventListener('pointermove', move, { passive: true })

    import('../three/stage.js')
      .then(({ createStage }) => {
        if (stopped) return
        stage.current = createStage(node, { metal: metalNow.current, calm })
        stage.current.setLid(opened)
        resize()
        seen.observe(section.current)
        sized.observe(holder.current)
        setMode('live')
      })
      .catch(() => !stopped && giveUp())

    return () => {
      stopped = true
      stop()
      seen.disconnect()
      sized.disconnect()
      node.removeEventListener('webglcontextlost', lost)
      document.removeEventListener('visibilitychange', play)
      removeEventListener('pointermove', move)
      stage.current?.dispose()
      stage.current = null
    }
  }, [])

  const panel = (i) => (node) => {
    if (node) panels.current[i] = node
  }

  return (
    <section className={`stage ${mode}`} ref={section} id="rings">
      <div className="stage-track">
      <div className="stage-view" ref={holder}>
        <canvas ref={canvas} aria-hidden="true" />
        {mode === 'image' && <img src={boxImage('luxe', metal)} alt="علبة حمراء مفتوحة فيها أربعة خواتم" />}
        <MetalSwitch name="stage-metal" value={metal} options={['gold', 'silver']} onChange={onMetal} />
      </div>
      </div>
      <div className="panel-hero" ref={panel(0)}><div>{hero}</div></div>
      <ol>
        {VOWS.map(([line, text], i) => (
          <li key={line} ref={panel(i + 1)}>
            <div>
              <h2>{line}</h2>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="panel-hero" ref={panel(5)}><div>{finale}</div></div>
    </section>
  )
}
