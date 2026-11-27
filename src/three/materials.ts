import * as THREE from 'three'

/** 确定性伪随机：保证 Canvas 纹理每次刷新一致 */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  srgb = true,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas 2d unavailable')
  draw(ctx)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/** 画一张高度图（灰阶），供 normal/roughness 派生 */
function makeHeight(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, size, size)
  draw(ctx, size)
  return canvas
}

/** 由高度图生成法线贴图（Sobel） */
function normalFromHeight(src: HTMLCanvasElement, strength = 1.6): THREE.CanvasTexture {
  const size = src.width
  const sctx = src.getContext('2d')!
  const data = sctx.getImageData(0, 0, size, size).data
  const height = (x: number, y: number) => data[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255
  const out = document.createElement('canvas')
  out.width = size
  out.height = size
  const octx = out.getContext('2d')!
  const img = octx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = height(x + 1, y) - height(x - 1, y)
      const dy = height(x, y + 1) - height(x, y - 1)
      const nx = -dx * strength
      const ny = -dy * strength
      const nz = 1
      const len = Math.hypot(nx, ny, nz)
      const i = (y * size + x) * 4
      img.data[i] = Math.round((nx / len * 0.5 + 0.5) * 255)
      img.data[i + 1] = Math.round((ny / len * 0.5 + 0.5) * 255)
      img.data[i + 2] = Math.round((nz / len * 0.5 + 0.5) * 255)
      img.data[i + 3] = 255
    }
  }
  octx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(out)
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

/** 由高度图生成粗糙度贴图 */
function roughFromHeight(src: HTMLCanvasElement, base = 0.45, contrast = 0.35): THREE.CanvasTexture {
  const size = src.width
  const sctx = src.getContext('2d')!
  const data = sctx.getImageData(0, 0, size, size).data
  const out = document.createElement('canvas')
  out.width = size
  out.height = size
  const octx = out.getContext('2d')!
  const img = octx.createImageData(size, size)
  for (let i = 0; i < data.length; i += 4) {
    const v = base + (data[i] / 255 - 0.5) * contrast
    const g = Math.round(Math.min(1, Math.max(0.05, v)) * 255)
    img.data[i] = g
    img.data[i + 1] = g
    img.data[i + 2] = g
    img.data[i + 3] = 255
  }
  octx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(out)
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

/** 拉丝金属：横向细密划痕 */
function brushedMaps(size = 512) {
  const rnd = mulberry32(11)
  const h = makeHeight(size, (ctx, s) => {
    for (let i = 0; i < 900; i++) {
      const y = rnd() * s
      ctx.strokeStyle = `rgba(255,255,255,${0.05 + rnd() * 0.12})`
      ctx.lineWidth = 0.6 + rnd() * 1.6
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(s, y + (rnd() - 0.5) * 4)
      ctx.stroke()
    }
  })
  return { normal: normalFromHeight(h, 0.9), rough: roughFromHeight(h, 0.4, 0.4) }
}

/** 塑料：细微橘皮 */
function plasticMaps(size = 512) {
  const rnd = mulberry32(23)
  const h = makeHeight(size, (ctx, s) => {
    for (let i = 0; i < 2600; i++) {
      const r = 1 + rnd() * 4
      ctx.beginPath()
      ctx.arc(rnd() * s, rnd() * s, r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255,255,255,${0.04 + rnd() * 0.08})`
      ctx.fill()
    }
  })
  return { normal: normalFromHeight(h, 0.5), rough: roughFromHeight(h, 0.4, 0.25) }
}

/** PCB：玻纤编织 + 阻焊起伏 */
export function pcbMaps(size = 1024) {
  const rnd = mulberry32(37)
  const h = makeHeight(size, (ctx, s) => {
    for (let x = 0; x < s; x += 3) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)'
      ctx.fillRect(x, 0, 1, s)
    }
    for (let y = 0; y < s; y += 3) {
      ctx.fillStyle = 'rgba(0,0,0,0.05)'
      ctx.fillRect(0, y, s, 1)
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.03 + rnd() * 0.05})`
      ctx.fillRect(rnd() * s, rnd() * s, 2 + rnd() * 6, 1 + rnd() * 2)
    }
  })
  return { normal: normalFromHeight(h, 0.35), rough: roughFromHeight(h, 0.55, 0.2) }
}

/** 木纹高度图 */
function woodMaps(size = 512) {
  const rnd = mulberry32(53)
  const h = makeHeight(size, (ctx, s) => {
    for (let i = 0; i < 160; i++) {
      const y = rnd() * s
      ctx.strokeStyle = `rgba(0,0,0,${0.1 + rnd() * 0.25})`
      ctx.lineWidth = 0.8 + rnd() * 2.2
      ctx.beginPath()
      ctx.moveTo(0, y)
      for (let x = 0; x <= s; x += 12) ctx.lineTo(x, y + Math.sin((x + i * 21) / 40) * 2.4)
      ctx.stroke()
    }
  })
  return { normal: normalFromHeight(h, 0.8), rough: roughFromHeight(h, 0.5, 0.25) }
}

/** PCB：深色阻焊 + 铜走线 + 丝印 + 焊盘（近看不是示意图） */
export function pcbTexture(): THREE.CanvasTexture {
  return makeTexture(1024, 1024, (ctx) => {
    const rnd = mulberry32(7)
    ctx.fillStyle = '#0c1512'
    ctx.fillRect(0, 0, 1024, 1024)

    for (let i = 0; i < 9000; i++) {
      const a = 0.012 + rnd() * 0.025
      ctx.fillStyle = `rgba(120,150,130,${a})`
      ctx.fillRect(rnd() * 1024, rnd() * 1024, 2, 2)
    }

    // 走线
    ctx.lineCap = 'square'
    for (let i = 0; i < 320; i++) {
      let x = Math.floor(rnd() * 1024)
      let y = Math.floor(rnd() * 1024)
      ctx.strokeStyle = `rgba(${56 + rnd() * 34},${88 + rnd() * 34},${66 + rnd() * 26},${0.28 + rnd() * 0.22})`
      ctx.lineWidth = 0.8 + Math.floor(rnd() * 2)
      ctx.beginPath()
      ctx.moveTo(x, y)
      const segs = 2 + Math.floor(rnd() * 4)
      for (let s = 0; s < segs; s++) {
        const len = 30 + rnd() * 190
        const dir = Math.floor(rnd() * 4)
        if (dir === 0) x += len
        else if (dir === 1) x -= len
        else if (dir === 2) y += len
        else y -= len
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }

    // 焊盘 / 过孔
    for (let i = 0; i < 900; i++) {
      const x = rnd() * 1024
      const y = rnd() * 1024
      const r = 1.6 + rnd() * 2.4
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(198,170,112,0.55)'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(x, y, r * 0.42, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(6,10,9,0.92)'
      ctx.fill()
    }

    // 贴片焊盘（矩形）
    for (let i = 0; i < 260; i++) {
      const w = 3 + rnd() * 10
      const h = 2 + rnd() * 4
      ctx.fillStyle = 'rgba(196,170,116,0.5)'
      ctx.fillRect(rnd() * 1000, rnd() * 1000, w, h)
    }

    // 丝印：序号/方框/小字块
    ctx.fillStyle = 'rgba(220,224,218,0.55)'
    for (let i = 0; i < 320; i++) {
      ctx.fillRect(rnd() * 1000, rnd() * 1000, 5 + rnd() * 34, 1.6 + rnd() * 1.6)
    }
    for (let i = 0; i < 60; i++) {
      ctx.strokeStyle = 'rgba(220,224,218,0.32)'
      ctx.lineWidth = 1.2
      ctx.strokeRect(rnd() * 980, rnd() * 980, 10 + rnd() * 50, 10 + rnd() * 50)
    }
  })
}

export function socketPinsTexture(): THREE.CanvasTexture {
  return makeTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#141819'
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < 24; j++) {
        const x = 10 + i * 20.5
        const y = 10 + j * 20.5
        ctx.beginPath()
        ctx.arc(x, y, 3.9, 0, Math.PI * 2)
        ctx.fillStyle = '#c9a961'
        ctx.fill()
        ctx.beginPath()
        ctx.arc(x - 0.8, y - 0.8, 1.3, 0, Math.PI * 2)
        ctx.fillStyle = '#fff3d0'
        ctx.fill()
      }
    }
  })
}

export function meshPanelTexture(): THREE.CanvasTexture {
  return makeTexture(512, 512, (ctx) => {
    ctx.clearRect(0, 0, 512, 512)
    ctx.fillStyle = '#232527'
    for (let y = 5; y < 512; y += 9) {
      for (let x = 5; x < 512; x += 9) {
        ctx.beginPath()
        ctx.arc(x, y, 2.7, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  })
}

export function woodTexture(): THREE.CanvasTexture {
  return makeTexture(1024, 512, (ctx) => {
    const rnd = mulberry32(19)
    ctx.fillStyle = '#7d5c42'
    ctx.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 220; i++) {
      ctx.strokeStyle = `rgba(${46 + rnd() * 26},${31 + rnd() * 18},${18 + rnd() * 12},${0.08 + rnd() * 0.12})`
      ctx.lineWidth = 0.6 + rnd() * 1.8
      const y = rnd() * 512
      ctx.beginPath()
      ctx.moveTo(0, y)
      for (let x = 0; x <= 1024; x += 8) {
        ctx.lineTo(x, y + Math.sin((x + i * 23) / 58) * 3.2 + Math.sin(x / 13 + i) * 0.9 + rnd() * 0.7)
      }
      ctx.stroke()
    }
    for (let k = 0; k < 5; k++) {
      const cx = rnd() * 1024
      const cy = rnd() * 512
      for (let r = 2; r < 16; r += 2) {
        ctx.beginPath()
        ctx.ellipse(cx, cy, r * 2.4, r * 0.7, 0.1, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(52,34,20,${0.06 + rnd() * 0.06})`
        ctx.lineWidth = 1
        ctx.stroke()
      }
    }
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = `rgba(255,240,220,${rnd() * 0.025})`
      ctx.fillRect(rnd() * 1024, rnd() * 512, 1.4, 1.4)
    }
  })
}

export function labelTexture(text: string, sub = ''): THREE.CanvasTexture {
  return makeTexture(512, 128, (ctx) => {
    ctx.clearRect(0, 0, 512, 128)
    ctx.fillStyle = '#dfe6ea'
    ctx.font = '600 44px "Segoe UI", "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 256, sub ? 46 : 64)
    if (sub) {
      ctx.fillStyle = 'rgba(223,230,234,0.5)'
      ctx.font = '400 22px "Segoe UI", sans-serif'
      ctx.fillText(sub, 256, 92)
    }
  })
}

export function pegboardTexture(): THREE.CanvasTexture {
  return makeTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#3a3f42'
    ctx.fillRect(0, 0, 512, 512)
    for (let y = 12; y < 512; y += 26) {
      for (let x = 12; x < 512; x += 26) {
        ctx.beginPath()
        ctx.arc(x, y, 4.2, 0, Math.PI * 2)
        ctx.fillStyle = '#15181a'
        ctx.fill()
      }
    }
  })
}

export function concreteTexture(): THREE.CanvasTexture {
  return makeTexture(512, 512, (ctx) => {
    const rnd = mulberry32(31)
    ctx.fillStyle = '#6d6862'
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 260; i++) {
      const r = 6 + rnd() * 40
      ctx.beginPath()
      ctx.arc(rnd() * 512, rnd() * 512, r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(${40 + rnd() * 40},${38 + rnd() * 34},${34 + rnd() * 30},${0.04 + rnd() * 0.07})`
      ctx.fill()
    }
  })
}

/** 材质工厂：金属各向异性、塑料 clearcoat、橡胶 sheen、玻璃 transmission */
export function createMaterials() {
  const brushed = brushedMaps()
  const plastic = plasticMaps()
  const wood = woodMaps()
  const pcb = pcbMaps()
  brushed.normal.repeat.set(2, 2)
  brushed.rough.repeat.set(2, 2)
  plastic.normal.repeat.set(3, 3)
  plastic.rough.repeat.set(3, 3)
  wood.normal.repeat.set(1.5, 1)
  wood.rough.repeat.set(1.5, 1)
  pcb.normal.repeat.set(1, 1)
  pcb.rough.repeat.set(1, 1)

  return {
    casePaint: new THREE.MeshPhysicalMaterial({
      color: '#3d454c', metalness: 0.5, roughness: 0.48,
      roughnessMap: brushed.rough, normalMap: brushed.normal, normalScale: new THREE.Vector2(0.35, 0.5),
      anisotropy: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.5,
    }),
    shroudPaint: new THREE.MeshPhysicalMaterial({
      color: '#2c3237', metalness: 0.25, roughness: 0.4,
      roughnessMap: plastic.rough, normalMap: plastic.normal, normalScale: new THREE.Vector2(0.25, 0.25),
      clearcoat: 0.55, clearcoatRoughness: 0.3,
    }),
    steel: new THREE.MeshPhysicalMaterial({
      color: '#b4b9be', metalness: 0.9, roughness: 0.34,
      roughnessMap: brushed.rough, normalMap: brushed.normal, normalScale: new THREE.Vector2(0.3, 0.5),
      anisotropy: 0.5, clearcoat: 0.1,
    }),
    darkSteel: new THREE.MeshPhysicalMaterial({
      color: '#63696f', metalness: 0.85, roughness: 0.42, roughnessMap: brushed.rough, anisotropy: 0.4,
    }),
    alu: new THREE.MeshPhysicalMaterial({
      color: '#878d93', metalness: 0.6, roughness: 0.5,
      roughnessMap: brushed.rough, normalMap: brushed.normal, normalScale: new THREE.Vector2(0.4, 0.6),
      anisotropy: 0.55,
    }),
    copper: new THREE.MeshPhysicalMaterial({
      color: '#a9653c', metalness: 0.9, roughness: 0.28, anisotropy: 0.3,
    }),
    gold: new THREE.MeshPhysicalMaterial({ color: '#c9a227', metalness: 1, roughness: 0.22, anisotropy: 0.3 }),
    blackPlastic: new THREE.MeshPhysicalMaterial({
      color: '#141618', metalness: 0.05, roughness: 0.42,
      normalMap: plastic.normal, normalScale: new THREE.Vector2(0.2, 0.2),
      clearcoat: 0.4, clearcoatRoughness: 0.35,
    }),
    darkPlastic: new THREE.MeshPhysicalMaterial({
      color: '#262b30', metalness: 0.08, roughness: 0.52,
      normalMap: plastic.normal, normalScale: new THREE.Vector2(0.2, 0.2),
      clearcoat: 0.25,
    }),
    slotPlastic: new THREE.MeshPhysicalMaterial({ color: '#41474d', metalness: 0.15, roughness: 0.5, clearcoat: 0.2 }),
    pcbGreen: new THREE.MeshPhysicalMaterial({
      color: '#18241f', metalness: 0.05, roughness: 0.6,
      normalMap: pcb.normal, roughnessMap: pcb.rough, normalScale: new THREE.Vector2(0.3, 0.3),
    }),
    rubber: new THREE.MeshPhysicalMaterial({
      color: '#101112', metalness: 0, roughness: 0.82, sheen: 0.5, sheenRoughness: 0.7,
      sheenColor: new THREE.Color('#3a3f45'),
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#e8f3f4', metalness: 0, roughness: 0.03, transmission: 1, thickness: 0.004,
      ior: 1.5, transparent: true, side: THREE.DoubleSide,
    }),
    fanBlade: new THREE.MeshPhysicalMaterial({
      color: '#2f373e', metalness: 0.15, roughness: 0.5, side: THREE.DoubleSide,
      clearcoat: 0.15, clearcoatRoughness: 0.4,
      normalMap: plastic.normal, normalScale: new THREE.Vector2(0.2, 0.2),
    }),
    wood: new THREE.MeshPhysicalMaterial({
      color: '#9c7a58', roughness: 0.55, metalness: 0.02,
      normalMap: wood.normal, roughnessMap: wood.rough, normalScale: new THREE.Vector2(0.35, 0.35),
      clearcoat: 0.15, clearcoatRoughness: 0.6,
    }),
  }
}

export type PartMaterials = ReturnType<typeof createMaterials>
