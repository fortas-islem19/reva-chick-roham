// المشهد: العلبة تُفتح ويضيء ضوؤها، ثم يخرج كل خاتم مع تقدّم التمرير.
import * as THREE from 'three'
import { createBox, CUSHION_TOP } from './box.js'
import { createEnvironment, createGemMaterial, glintTexture, glowTexture, METAL_COLORS } from './materials.js'
import { createRing, RING_KINDS } from './rings.js'

const FOV = 28
const SPAN = 2 * Math.tan((FOV / 2) * (Math.PI / 180)) // ارتفاع المشهد المرئي على مسافة 1
const { lerp, clamp, smoothstep, damp } = THREE.MathUtils

// كما في صور المتجر: التاج والمفتوح معاً، والبيضاوي والسادة معاً
const REST = {
  crown: [-1.08, CUSHION_TOP + 0.16, -0.2],
  open: [-1.08, CUSHION_TOP - 0.02, 0.16],
  oval: [1.08, CUSHION_TOP + 0.16, -0.16],
  plain: [1.08, CUSHION_TOP - 0.02, 0.22],
}
const TILT = { crown: 0.72, oval: 0.95, open: 0.6, plain: 0.5 }

export function createStage(canvas, { metal = 'gold', box: boxKind = 'luxe', still = false, calm = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: still })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  const scene = new THREE.Scene()
  scene.environment = createEnvironment(renderer)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 80)

  const metalMaterial = new THREE.MeshStandardMaterial({ color: METAL_COLORS[metal], metalness: 1, roughness: 0.13, envMapIntensity: 1.15 })
  const clasp = new THREE.MeshStandardMaterial({ color: METAL_COLORS.gold, metalness: 1, roughness: 0.2 })
  const gemMaterial = createGemMaterial()

  const world = new THREE.Group()
  scene.add(world)
  const box = createBox(boxKind, clasp)
  world.add(box.group)

  const key = new THREE.DirectionalLight(0xfff3e6, 1.5)
  key.position.set(-3.5, 9, 7)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -4, near: 1, far: 22 })
  key.shadow.bias = -0.0008
  key.shadow.normalBias = 0.02
  key.shadow.radius = 5
  scene.add(key)

  // ضوء الغطاء
  const lamp = new THREE.SpotLight(0xeaf0ff, 0, 9, 1.05, 0.9, 1.2)
  lamp.position.set(0, 0.35, box.D - 0.42)
  lamp.target.position.set(0, 1.4, 0.3)
  box.lid.add(lamp)
  world.add(lamp.target)
  const bulb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('225,235,255'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }))
  bulb.position.set(0, 0.34, box.D - 0.4)
  bulb.scale.setScalar(0.75)
  if (boxKind === 'luxe') box.lid.add(bulb)

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(...(still ? [6.6, 5] : [11, 8])), new THREE.MeshBasicMaterial({ map: glowTexture('12,0,4'), transparent: true, depthWrite: false, opacity: still ? 0.5 : 0.85 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.set(0, -0.01, 0.1)
  world.add(ground)

  // ستار داكن بين العلبة والخاتم المعروض حتى يبرز وحده
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x2b0610, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }))
  veil.visible = false
  scene.add(veil)

  const glint = glintTexture()
  const glints = []
  const rings = RING_KINDS.map((kind) => {
    const ring = createRing(kind, metalMaterial, gemMaterial)
    const spin = new THREE.Group()
    spin.add(ring.group)
    const holder = new THREE.Group()
    holder.add(spin)
    scene.add(holder)
    for (const at of ring.glints) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glint, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 }))
      sprite.position.copy(at)
      ring.group.add(sprite)
      glints.push({ sprite, phase: glints.length * 1.7, rate: 0.9 + (glints.length % 3) * 0.23 })
    }
    return { kind, holder, spin, rest: new THREE.Vector3(...REST[kind]) }
  })

  const view = { w: 1, h: 1, ratio: 1, wide: true }
  const state = { target: 0, progress: 0, lid: still ? 1 : 0, px: 0, py: 0, mx: 0, my: 0, metalMix: 0 }
  const color = new THREE.Color(METAL_COLORS[metal])
  const focus = new THREE.Vector3()
  const quaternion = new THREE.Quaternion()
  const look = new THREE.Vector3()
  const upright = new THREE.Quaternion()
  const euler = new THREE.Euler()

  function pose(time, delta) {
    const ease = (from, to, speed) => (still || calm ? to : damp(from, to, speed, delta))
    state.progress = ease(state.progress, state.target, 7)
    state.mx = ease(state.mx, state.px, 4)
    state.my = ease(state.my, state.py, 4)
    metalMaterial.color.lerp(color, still || calm ? 1 : 1 - Math.exp(-6 * delta))

    const s = state.progress
    // القصة بين الافتتاح (0) والختام (5)، وفيهما تعود الخواتم كلها إلى العلبة
    const story = smoothstep(s, 0.12, 0.95) * (1 - smoothstep(s, 4.1, 4.9))
    const aspect = view.w / view.h

    // الغطاء والضوء
    const lid = state.lid
    box.open(lid)
    const sunk = 1.7 * (1 - smoothstep(lid, 0.3, 0.95)) // الخواتم ترتفع من الوسادة مع الغطاء
    const light = smoothstep(lid, 0.35, 1)
    lamp.intensity = boxKind === 'luxe' ? light * lerp(34, 12, story) : 0
    bulb.material.opacity = light * lerp(0.95, 0.4, story)
    scene.environmentIntensity = still ? 1 : lerp(0.5, 1, smoothstep(lid, 0, 0.8))

    // الكاميرا
    // على الهواتف القصيرة يأخذ النص حصة أكبر من الشاشة، فتبتعد العلبة قليلاً
    const short = view.wide ? 1 : Math.min(1.3, Math.max(1, 790 / view.h))
    const fit = still ? 7.5 / SPAN : (short * Math.max(view.wide ? 8.5 : 6.9, (view.wide ? 9.6 : 5.9) / aspect)) / SPAN
    const dist = lerp(fit, fit * 0.96, story)
    const angle = 0.27 + state.my * 0.05 + (1 - lid) * 0.12
    const swing = still ? -0.3 : state.mx * 0.16 + (calm ? -0.12 : Math.sin(time * 0.32) * 0.1 - 0.12) * (1 - story)
    look.set(0, still ? 2.3 : 2.45, 0)
    camera.position.set(Math.sin(swing) * Math.cos(angle) * dist, look.y + Math.sin(angle) * dist, Math.cos(swing) * Math.cos(angle) * dist)
    camera.lookAt(look)
    if (!still) {
      const x = view.wide ? 0.2 : 0
      const y = view.wide ? lerp(-0.035, 0.02, story) : lerp(-0.115, 0.13, story)
      camera.setViewOffset(view.w, view.h, x * view.w, y * view.h, view.w, view.h)
    }
    camera.updateMatrixWorld()
    world.position.set(0, -1.9 * story, -2.2 * story)

    // كل خاتم: من مكانه في الوسادة إلى أمام الكاميرا
    const near = Math.max(3.5, (view.wide ? 5.4 : 2.6) / aspect) / SPAN
    camera.getWorldDirection(focus).multiplyScalar(near).add(camera.position)
    veil.visible = story > 0.01
    veil.material.opacity = story * 0.84
    veil.quaternion.copy(camera.quaternion)
    veil.position.copy(camera.position).addScaledVector(camera.getWorldDirection(look), near + 1.5)
    veil.scale.set((near + 1.5) * SPAN * aspect * 2, (near + 1.5) * SPAN * 2, 1)
    rings.forEach((ring, i) => {
      const away = Math.abs(s - (i + 1))
      const out = still ? 0 : 1 - smoothstep(away, 0.14, 0.62)
      const arcLift = Math.sin(out * Math.PI) * 0.5
      const rest = ring.rest
      ring.holder.position.set(rest.x, rest.y - sunk + world.position.y, rest.z + world.position.z).lerp(focus, out)
      ring.holder.position.y += arcLift
      euler.set(TILT[ring.kind], calm ? -0.12 : Math.sin(time * 0.7 + i) * 0.36, 0)
      quaternion.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(euler))
      ring.holder.quaternion.slerpQuaternions(upright, quaternion, out)
      ring.spin.position.y = -0.34 * out
    })

    for (const g of glints) {
      const wave = still ? (g.phase % 3.4 === 0 ? 0.9 : 0.25) : Math.max(0, Math.sin(time * g.rate + g.phase)) ** 14
      g.sprite.material.opacity = wave * light * (calm ? 0.5 : 1)
      g.sprite.scale.setScalar(0.25 + wave * 0.55)
    }
  }

  function resize(width, height, ratio) {
    Object.assign(view, { w: width, h: height, ratio, wide: width / height > 1 })
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  return {
    resize,
    setMetal: (name) => color.set(METAL_COLORS[name]),
    setProgress: (value) => (state.target = clamp(value, 0, rings.length + 1)),
    setPointer: (x, y) => Object.assign(state, { px: x, py: y }),
    setLid: (value) => (state.lid = value),
    render(time, delta) {
      pose(time, delta)
      renderer.render(scene, camera)
    },
    get ratio() {
      return view.ratio
    },
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose()
        for (const m of [o.material].flat()) {
          m?.map?.dispose()
          m?.dispose()
        }
      })
      scene.environment.dispose()
      renderer.dispose()
    },
  }
}
