import * as THREE from 'three'

export const METAL_COLORS = { gold: 0xf7cf82, silver: 0xf1f2f7 }

/** استوديو مظلم بألواح ضوء كبيرة: هذا ما يعطي المعدن خطوطه اللامعة */
export function createEnvironment(renderer) {
  const scene = new THREE.Scene()
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 16),
    new THREE.MeshBasicMaterial({ color: 0x77737c, side: THREE.BackSide }),
  )
  scene.add(room)
  const panel = (w, h, position, intensity, tint = 0xffffff) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(intensity), side: THREE.DoubleSide }))
    mesh.position.set(...position)
    mesh.lookAt(0, 0, 0)
    scene.add(mesh)
  }
  panel(12, 5, [0, 12, 3], 7)
  panel(3, 13, [-12, 3, 4], 6, 0xfff1de)
  panel(1.6, 13, [11, 3, 6], 9)
  panel(8, 2, [3, 6, 13], 3.2)
  panel(2, 2, [-5, 2, 14], 7)
  panel(18, 6, [0, 2, -14], 1.1, 0xffc2b8)
  panel(14, 14, [0, -12, 0], 0.9, 0xffe9e4)
  // شرائط داكنة رفيعة ترسم حدود المعدن
  panel(1.2, 16, [-7, 1, 10], 0.02)
  panel(1.2, 16, [7.5, 1, 9], 0.02)
  panel(16, 1.1, [0, -3.5, 11], 0.05)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const texture = pmrem.fromScene(scene, 0.015).texture
  pmrem.dispose()
  scene.traverse((o) => {
    o.geometry?.dispose()
    o.material?.dispose()
  })
  return texture
}

// الحجر: شعاع ينكسر داخل الأوجه ويرتد بينها ثم يخرج بألوان متفرقة.
// كل حجر محدّب، فيكفي تقاطع الشعاع مع مستويات أوجهه بدل شبكة كاملة.
export function createGemMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 gem;
      attribute vec4 axis; // الاتجاه العلوي للحجر، ثم نسبة الطول إلى العرض
      varying vec3 vGem;
      varying vec3 vView;
      varying vec3 vUp;
      varying float vRatio;
      varying mat3 vTurn;
      void main() {
        vGem = gem;
        vUp = axis.xyz;
        vRatio = axis.w;
        vTurn = mat3(modelMatrix);
        vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
        vView = position - eye;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vGem;
      varying vec3 vView;
      varying vec3 vUp;
      varying float vRatio;
      varying mat3 vTurn;
      const float STEP = 0.7853981634;

      float lamp(vec3 d, vec3 at, float size, float power) {
        return power * smoothstep(1.0 - size, 1.0 - size * 0.5, dot(d, normalize(at)));
      }
      float studio(vec3 d) {
        float v = 0.16 + 0.55 * smoothstep(-0.7, 0.8, d.y);
        // نوافذ ضوء متقاطعة تعطي التباين بين الأوجه
        v *= 0.35 + 0.95 * smoothstep(-0.15, 0.25, sin(d.x * 7.0 + 1.0) * sin(d.y * 6.0 + d.z * 5.0));
        v += lamp(d, vec3(0.0, 1.0, 0.3), 0.05, 2.6);
        v += lamp(d, vec3(-1.0, 0.4, 0.5), 0.035, 3.0);
        v += lamp(d, vec3(1.0, 0.3, 0.6), 0.025, 3.4);
        v += lamp(d, vec3(0.25, 0.55, 1.0), 0.02, 3.0);
        v += lamp(d, vec3(-0.45, -0.35, 0.9), 0.025, 2.6);
        v += lamp(d, vec3(0.5, -0.8, 0.2), 0.03, 2.2);
        v += lamp(d, vec3(-0.6, 0.5, -0.7), 0.035, 2.6);
        v += lamp(d, vec3(0.7, 0.2, -0.8), 0.03, 2.6);
        return v;
      }
      vec3 outward(vec3 d) {
        d.z *= vRatio;
        vec3 side = vec3(vUp.y, -vUp.x, 0.0);
        return normalize(vTurn * (side * d.x + vUp * d.y + vec3(0.0, 0.0, d.z)));
      }
      void hit(vec3 p, vec3 d, vec3 n, float h, inout float t, inout vec3 face) {
        float k = dot(n, d);
        if (k > 0.0001) {
          float at = (h - dot(n, p)) / k;
          if (at > 0.0005 && at < t) { t = at; face = n; }
        }
      }
      void main() {
        vec3 side = vec3(vUp.y, -vUp.x, 0.0);
        vec3 d = normalize(vec3(dot(vView, side), dot(vView, vUp), vView.z / vRatio));
        vec3 n = normalize(cross(dFdx(vGem), dFdy(vGem)));
        n = faceforward(n, d, n);
        float fresnel = 0.17 + 0.83 * pow(1.0 - max(dot(-d, n), 0.0), 5.0);
        vec3 color = vec3(studio(outward(reflect(d, n)))) * fresnel;

        vec3 p = vGem;
        vec3 r = refract(d, n, 1.0 / 2.42);
        float power = 1.0 - fresnel;
        for (int bounce = 0; bounce < 4; bounce++) {
          float t = 9.0;
          vec3 face = vec3(0.0, 1.0, 0.0);
          hit(p, r, vec3(0.0, 1.0, 0.0), 0.34, t, face);
          for (int i = 0; i < 8; i++) {
            float a = float(i) * STEP;
            vec2 u = vec2(cos(a), sin(a));
            vec2 w = vec2(cos(a + STEP * 0.5), sin(a + STEP * 0.5));
            hit(p, r, vec3(u.x * 0.6, 0.8, u.y * 0.6), 0.59, t, face);
            hit(p, r, vec3(u.x * 0.66, -0.751, u.y * 0.66), 0.665, t, face);
            hit(p, r, vec3(w.x * 0.755, -0.656, w.y * 0.755), 0.745, t, face);
          }
          p += r * t;
          vec3 inward = -face;
          vec3 red = refract(r, inward, 2.36);
          vec3 mid = refract(r, inward, 2.42);
          vec3 blue = refract(r, inward, 2.5);
          float escape = dot(mid, mid) > 0.0 ? 0.83 : 0.0;
          if (escape > 0.0) {
            vec3 light = vec3(
              dot(red, red) > 0.0 ? studio(outward(red)) : 0.0,
              studio(outward(mid)),
              dot(blue, blue) > 0.0 ? studio(outward(blue)) : 0.0);
            color += power * escape * light;
          }
          power *= 1.0 - escape;
          r = reflect(r, inward);
        }
        color += power * studio(outward(r)) * 0.9;
        color = mix(vec3(dot(color, vec3(0.333))), color, 0.7) * vec3(1.05, 1.06, 1.12);
        gl_FragColor = vec4(color * 1.15, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

function paint(size, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d'), size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export const glintTexture = () =>
  paint(128, (c, s) => {
    const h = s / 2
    const core = c.createRadialGradient(h, h, 0, h, h, h * 0.45)
    core.addColorStop(0, 'rgba(255,255,255,1)')
    core.addColorStop(0.25, 'rgba(255,250,240,.35)')
    core.addColorStop(1, 'rgba(255,240,220,0)')
    c.fillStyle = core
    c.fillRect(0, 0, s, s)
    for (const [w, l] of [[3, h], [h, 3]]) {
      c.save()
      c.translate(h, h)
      c.scale(w === 3 ? 0.045 : 1, w === 3 ? 1 : 0.045)
      const ray = c.createRadialGradient(0, 0, 0, 0, 0, Math.max(w, l))
      ray.addColorStop(0, 'rgba(255,255,255,1)')
      ray.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = ray
      c.fillRect(-h * 1.0, -h * 1.0, s, s)
      c.restore()
    }
  })

export const glowTexture = (color = '255,255,255') =>
  paint(128, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
    g.addColorStop(0, `rgba(${color},1)`)
    g.addColorStop(0.35, `rgba(${color},.35)`)
    g.addColorStop(1, `rgba(${color},0)`)
    c.fillStyle = g
    c.fillRect(0, 0, s, s)
  })
