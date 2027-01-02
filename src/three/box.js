// علبة الهدية: قاعدة ووسادة وغطاء بمفصلة. luxe حمراء لامعة بقفل تاج وضوء، standard وردية مضلّعة.
import * as THREE from 'three'

const W = 4.6
const D = 3.7
export const CUSHION_TOP = 1.74

function outline(w, d, r, ribs = 0) {
  const points = []
  const corners = [[w / 2 - r, d / 2 - r, 0], [-w / 2 + r, d / 2 - r, 1], [-w / 2 + r, -d / 2 + r, 2], [w / 2 - r, -d / 2 + r, 3]]
  for (const [cx, cy, q] of corners)
    for (let i = 0; i <= 14; i++) {
      const a = (q + i / 14) * (Math.PI / 2)
      points.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r))
    }
  const shape = new THREE.Shape(points)
  if (!ribs) return shape
  const even = shape.getSpacedPoints(900)
  return new THREE.Shape(even.slice(0, -1).map((p, i) => p.multiplyScalar(1 + ribs * Math.sin((i / 900) * Math.PI * 2 * 90))))
}

function slab(shape, height, bevel, hole) {
  if (hole) shape.holes.push(new THREE.Path(hole.getPoints(1)))
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: height - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 8,
    curveSegments: 1,
  })
  return g.translate(0, 0, bevel).rotateX(-Math.PI / 2)
}

/** قاعدة تتسع قليلاً في الأسفل كما في العلبة الحقيقية */
function flare(g) {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const k = Math.max(0, 1 - p.getY(i) / 0.75)
    const s = 1 + 0.075 * k * k
    p.setX(i, p.getX(i) * s)
    p.setZ(i, p.getZ(i) * s)
  }
  g.computeVertexNormals()
  return g
}

function smoothSides(g) {
  // الحواف المستديرة مبنية من قطع مستقيمة، فننعّم الإضاءة عليها
  const p = g.attributes.position
  const n = g.attributes.normal
  const sums = new Map()
  const key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`
  const v = new THREE.Vector3()
  const all = []
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(n, i)
    const list = sums.get(key(i)) ?? []
    list.push(v.clone())
    sums.set(key(i), list)
    all.push(v.clone())
  }
  for (let i = 0; i < p.count; i++) {
    const sum = new THREE.Vector3()
    for (const other of sums.get(key(i))) if (other.dot(all[i]) > 0.7) sum.add(other)
    sum.normalize()
    n.setXYZ(i, sum.x, sum.y, sum.z)
  }
  return g
}

export function createBox(kind, gold) {
  const luxe = kind === 'luxe'
  const ribs = luxe ? 0 : 0.0035
  const shell = luxe
    ? new THREE.MeshPhysicalMaterial({ color: 0xb00514, roughness: 0.34, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.9 })
    : new THREE.MeshPhysicalMaterial({ color: 0xf07fa8, roughness: 0.75, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffc4d8), envMapIntensity: 0.55 })
  const velvet = new THREE.MeshPhysicalMaterial({
    color: luxe ? 0xe9e5f1 : 0xf1e6d8,
    roughness: 1,
    sheen: 0.6,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xffffff),
    envMapIntensity: 0.34,
  })
  const group = new THREE.Group()
  const add = (parent, geometry, material, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(0, y, z)
    mesh.castShadow = material === shell
    mesh.receiveShadow = true
    if (parent !== group) mesh.receiveShadow = false
    parent.add(mesh)
    return mesh
  }

  add(group, smoothSides(flare(slab(outline(W, D, 0.72, ribs), 1.55, 0.09))), shell)
  add(group, smoothSides(slab(outline(W - 0.34, D - 0.34, 0.58), 0.5, 0.15)), velvet, CUSHION_TOP - 0.5)
  const slit = add(group, new THREE.BoxGeometry(W - 0.75, 0.012, 0.035), new THREE.MeshBasicMaterial({ color: luxe ? 0x9d93ad : 0xb7a28c }), CUSHION_TOP)
  slit.receiveShadow = false

  // الغطاء يدور حول مفصلة خلفية
  const lid = new THREE.Group()
  lid.position.set(0, 1.56, -D / 2)
  group.add(lid)
  const c = D / 2
  add(lid, smoothSides(slab(outline(W, D, 0.72, ribs), 0.95, 0.05, outline(W - 0.26, D - 0.26, 0.6))), shell, 0, c)
  add(lid, smoothSides(slab(outline(W, D, 0.72, ribs), 0.22, 0.1)), shell, 0.86, c)
  add(lid, smoothSides(slab(outline(W - 0.24, D - 0.24, 0.61), 0.84, 0.06, outline(W - 0.62, D - 0.62, 0.45))), velvet, 0.03, c)
  add(lid, slab(outline(W - 0.5, D - 0.5, 0.5), 0.06, 0), velvet, 0.8, c)

  let crown = null
  if (luxe) {
    const s = new THREE.Shape()
    s.moveTo(-0.28, 0)
    for (const [x, y] of [[-0.36, 0.3], [-0.19, 0.17], [-0.11, 0.37], [0, 0.2], [0.11, 0.37], [0.19, 0.17], [0.36, 0.3], [0.28, 0]]) s.lineTo(x, y)
    crown = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 4 }), gold)
    crown.position.set(0, 0.14, D + 0.01)
    lid.add(crown)
  } else {
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), gold)
    stud.position.set(0, 0.16, D + 0.04)
    lid.add(stud)
  }

  /** 0 مغلقة، 1 مفتوحة. التاج يستدير مع الغطاء ليبقى مواجهاً للناظر */
  const open = (k) => {
    lid.rotation.x = -1.83 * k
    if (crown) crown.rotation.x = (Math.PI / 2) * k
  }

  return { group, lid, D, open }
}
