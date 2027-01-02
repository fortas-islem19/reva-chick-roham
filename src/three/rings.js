// الخواتم الأربعة وأحجارها، مبنية هندسياً (بلا ملفات نماذج خارجية).
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const R = 0.82 // نصف قطر الخاتم
const UP = new THREE.Vector3(0, 1, 0)

/** حجر مقطوع بأوجه حقيقية: سطح، تاج، حزام ورأس سفلي */
function gemGeometry(rx, rz, sides = 8) {
  const ring = (n, r, y, twist = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = ((i + twist) / n) * Math.PI * 2
      return new THREE.Vector3(Math.cos(a) * r * rx, y * rx, Math.sin(a) * r * rz)
    })
  const n = sides
  const table = ring(n, 0.55, 0.34)
  const star = ring(n, 0.8, 0.2, 0.5)
  const girdle = ring(n * 2, 1, 0)
  const belt = ring(n * 2, 1, -0.05)
  const pavilion = ring(n, 0.5, -0.46, 0.5)
  const top = new THREE.Vector3(0, 0.34 * rx, 0)
  const culet = new THREE.Vector3(0, -0.86 * rx, 0)
  const p = []
  const tri = (a, b, c) => p.push(a, c, b)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const g = (k) => girdle[(k + 2 * n) % (2 * n)]
    const b = (k) => belt[(k + 2 * n) % (2 * n)]
    tri(top, table[i], table[j])
    tri(table[i], star[i], table[j])
    tri(table[j], star[i], star[j])
    tri(table[j], star[j], star[i])
    tri(star[i], g(2 * i), g(2 * i + 1))
    tri(star[i], g(2 * i + 1), g(2 * i + 2))
    tri(star[i], g(2 * i + 2), star[j])
    tri(star[i], table[i], g(2 * i))
    for (const k of [2 * i, 2 * i + 1]) {
      tri(g(k), b(k), g(k + 1))
      tri(g(k + 1), b(k), b(k + 1))
    }
    tri(b(2 * i), pavilion[i], b(2 * i + 1))
    tri(b(2 * i + 1), pavilion[i], b(2 * i + 2))
    tri(b(2 * i + 2), pavilion[i], pavilion[j])
    tri(pavilion[i], culet, pavilion[j])
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(p)
  geometry.computeVertexNormals()
  // كل الأوجه يجب أن تنظر إلى الخارج مهما كان ترتيب رؤوسها
  const pos = geometry.attributes.position
  const nor = geometry.attributes.normal
  for (let i = 0; i < pos.count; i++) {
    const d = pos.getX(i) * nor.getX(i) + pos.getY(i) * nor.getY(i) + pos.getZ(i) * nor.getZ(i)
    if (d < 0) nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i))
  }
  // إحداثيات كل نقطة داخل حجرها: يحتاجها تتبّع الضوء بعد دمج الأحجار
  const unit = new Float32Array(pos.count * 3)
  const axis = new Float32Array(pos.count * 4)
  for (let i = 0; i < pos.count; i++) {
    unit.set([pos.getX(i) / rx, pos.getY(i) / rx, pos.getZ(i) / rz], i * 3)
    axis.set([0, 1, 0, rz / rx], i * 4)
  }
  geometry.setAttribute('gem', new THREE.BufferAttribute(unit, 3))
  geometry.setAttribute('axis', new THREE.BufferAttribute(axis, 4))
  return geometry
}

/** نقطة على الخاتم: الزاوية صفر في الأعلى، و z على محور الإصبع */
const onRing = (a, z = 0, r = R) => new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r, z)

const place = (geometry, position, normal) =>
  geometry.clone().applyMatrix4(
    new THREE.Matrix4().compose(position, new THREE.Quaternion().setFromUnitVectors(UP, normal), new THREE.Vector3(1, 1, 1)),
  )

const plain = (geometry) => {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  g.deleteAttribute('uv')
  return g
}

function band(width, thickness) {
  const w = width / 2
  const points = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2
    const c = Math.cos(a)
    const s = Math.sin(a)
    return new THREE.Vector2(R + Math.sign(c) * Math.abs(c) ** 0.7 * thickness, Math.sign(s) * Math.abs(s) ** 0.55 * w)
  })
  return plain(new THREE.LatheGeometry(points, 120).rotateX(Math.PI / 2))
}

class Path extends THREE.Curve {
  constructor(from, to, lift) {
    super()
    Object.assign(this, { from, to, lift })
  }
  getPoint(t, target = new THREE.Vector3()) {
    const a = this.from + (this.to - this.from) * t
    return target.copy(onRing(a, this.lift(a)))
  }
}

const tube = (from, to, lift, radius, closed = false) => plain(new THREE.TubeGeometry(new Path(from, to, lift), 150, radius, 12, closed))

/** حجر صغير مع كأسه ومخالبه */
function setStone(out, a, z, size) {
  const normal = onRing(a, 0, 1)
  const gem = place(gemGeometry(size, size, 8), onRing(a, z, R + 0.06 + size * 0.5), normal)
  for (let i = 0; i < gem.attributes.axis.count; i++) gem.attributes.axis.setXYZ(i, normal.x, normal.y, normal.z)
  out.gems.push(gem)
  out.metal.push(plain(place(new THREE.CylinderGeometry(size * 1.02, size * 0.55, size * 0.75, 14, 1, true), onRing(a, z, R + 0.05 + size * 0.1), normal)))
  const side = new THREE.Vector3(Math.cos(a), -Math.sin(a), 0)
  for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const at = onRing(a, z + v * size * 0.72, R + 0.07 + size * 0.5).addScaledVector(side, u * size * 0.72)
    out.metal.push(plain(new THREE.SphereGeometry(size * 0.2, 8, 6).translate(at.x, at.y, at.z)))
  }
}

const BUILD = {
  crown(out) {
    const lift = (a) => {
      const k = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / 1.15
      return k < 1 ? -0.38 * (0.5 + 0.5 * Math.cos(k * Math.PI)) : 0
    }
    out.metal.push(tube(0, Math.PI * 2, lift, 0.058, true))
    for (let i = -6; i <= 6; i++) setStone(out, i * 0.155, lift(i * 0.155), i % 2 ? 0.07 : 0.105)
    out.glints.push(onRing(0, -0.38, R + 0.2), onRing(0.62, lift(0.62), R + 0.16))
  },
  oval(out) {
    out.metal.push(band(0.13, 0.055))
    const y = R + 0.42
    const gem = gemGeometry(0.44, 0.6, 12)
    out.gems.push(gem.translate(0, y, 0))
    for (const [x, z] of [[0.3, 0.42], [-0.3, 0.42], [0.3, -0.42], [-0.3, -0.42]]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x * 0.15, R - 0.02, z * 0.1),
        new THREE.Vector3(x * 0.75, R + 0.13, z * 0.7),
        new THREE.Vector3(x * 1.08, y - 0.02, z * 1.06),
        new THREE.Vector3(x * 0.92, y + 0.12, z * 0.92),
      ])
      out.metal.push(plain(new THREE.TubeGeometry(curve, 24, 0.036, 10)))
      out.metal.push(plain(new THREE.SphereGeometry(0.048, 12, 10).translate(x * 0.92, y + 0.12, z * 0.92)))
    }
    out.metal.push(plain(new THREE.TorusGeometry(0.25, 0.026, 10, 48).rotateX(Math.PI / 2).scale(1, 1, 1.35).translate(0, R + 0.15, 0)))
    out.glints.push(new THREE.Vector3(0.14, y + 0.17, 0.2), new THREE.Vector3(-0.26, y + 0.1, -0.24))
  },
  open(out) {
    const gap = 0.27
    out.metal.push(tube(gap, Math.PI * 2 - gap, () => 0, 0.058))
    for (const s of [1, -1]) {
      for (let i = 0; i < 6; i++) setStone(out, s * (gap + 0.05 + i * 0.165), 0, 0.1 - i * 0.006)
      const end = onRing(s * gap, 0)
      out.metal.push(plain(new THREE.SphereGeometry(0.07, 14, 10).translate(end.x, end.y, end.z)))
    }
    out.glints.push(onRing(gap + 0.05, 0, R + 0.17), onRing(-gap - 0.4, 0, R + 0.17))
  },
  plain(out) {
    out.metal.push(band(0.3, 0.07))
    out.glints.push(onRing(-0.45, 0.1, R + 0.08))
  },
}

export const RING_KINDS = ['crown', 'oval', 'open', 'plain']

export function createRing(kind, metalMaterial, gemMaterial) {
  const out = { metal: [], gems: [], glints: [] }
  BUILD[kind](out)
  const group = new THREE.Group()
  const metal = new THREE.Mesh(mergeGeometries(out.metal), metalMaterial)
  metal.castShadow = true
  group.add(metal)
  if (out.gems.length) group.add(new THREE.Mesh(mergeGeometries(out.gems.map(plain)), gemMaterial))
  return { group, glints: out.glints }
}
