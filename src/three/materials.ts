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

/** PCB：深墨绿底 + 铜走线 + 丝印 + 焊盘，半写实主板的关键贴图 */
export function pcbTexture(): THREE.CanvasTexture {
  return makeTexture(1024, 1024, (ctx) => {
    const rnd = mulberry32(7)
    ctx.fillStyle = '#0f1a17'
    ctx.fillRect(0, 0, 1024, 1024)

    // 底部噪点
    for (let i = 0; i < 6000; i++) {
      const a = 0.015 + rnd() * 0.03
      ctx.fillStyle = `rgba(150,190,170,${a})`
      ctx.fillRect(rnd() * 1024, rnd() * 1024, 2, 2)
    }

    // 铜走线：多段 45°/90° 路径
    ctx.lineCap = 'square'
    for (let i = 0; i < 240; i++) {
      let x = Math.floor(rnd() * 1024)
      let y = Math.floor(rnd() * 1024)
      ctx.strokeStyle = `rgba(${70 + rnd() * 40},${110 + rnd() * 40},${78 + rnd() * 30},${0.16 + rnd() * 0.14})`
      ctx.lineWidth = 1 + Math.floor(rnd() * 3)
      ctx.beginPath()
      ctx.moveTo(x, y)
      const segs = 2 + Math.floor(rnd() * 4)
      for (let s = 0; s < segs; s++) {
        const len = 40 + rnd() * 220
        const dir = Math.floor(rnd() * 4)
        if (dir === 0) x += len
        else if (dir === 1) x -= len
        else if (dir === 2) y += len
        else y -= len
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }

    // 焊盘与过孔
    for (let i = 0; i < 420; i++) {
      const x = rnd() * 1024
      const y = rnd() * 1024
      const r = 2 + rnd() * 3
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(196,166,110,0.5)'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(x, y, r * 0.45, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(10,14,18,0.9)'
      ctx.fill()
    }

    // 丝印：白灰细线与小字块
    ctx.fillStyle = 'rgba(214,218,214,0.5)'
    for (let i = 0; i < 220; i++) {
      const w = 6 + rnd() * 46
      const h = 2 + rnd() * 3
      ctx.fillRect(rnd() * 1000, rnd() * 1000, w, h)
    }
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = 'rgba(214,218,214,0.35)'
      ctx.lineWidth = 1.5
      const x = rnd() * 980
      const y = rnd() * 980
      ctx.strokeRect(x, y, 12 + rnd() * 60, 12 + rnd() * 60)
    }
  })
}

/** CPU 插槽针脚阵列贴图（避免 144 个独立 mesh） */
export function socketPinsTexture(): THREE.CanvasTexture {
  return makeTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#171b1d'
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 22; i++) {
      for (let j = 0; j < 22; j++) {
        const x = 16 + i * 22
        const y = 16 + j * 22
        ctx.beginPath()
        ctx.arc(x, y, 4.2, 0, Math.PI * 2)
        ctx.fillStyle = '#c9a961'
        ctx.fill()
        ctx.beginPath()
        ctx.arc(x - 0.8, y - 0.8, 1.6, 0, Math.PI * 2)
        ctx.fillStyle = '#fff3d0'
        ctx.fill()
      }
    }
  })
}

/** 机箱前面板网孔（透明洞） */
export function meshPanelTexture(): THREE.CanvasTexture {
  return makeTexture(512, 512, (ctx) => {
    ctx.clearRect(0, 0, 512, 512)
    ctx.fillStyle = '#232527'
    for (let y = 5; y < 512; y += 9) {
      for (let x = 5; x < 512; x += 9) {
        ctx.beginPath()
        ctx.arc(x, y, 2.9, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  })
}

/** 显卡导流罩顶盖：3 个圆形开孔（透明）= 风扇透光孔 */
export function fanCutoutTexture(): THREE.CanvasTexture {
  return makeTexture(1024, 512, (ctx) => {
    ctx.fillStyle = '#3f464d'
    ctx.fillRect(0, 0, 1024, 512)
    const rnd = mulberry32(53)
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = `rgba(255,255,255,${rnd() * 0.03})`
      ctx.fillRect(rnd() * 1024, rnd() * 512, 2, 2)
    }
    ctx.globalCompositeOperation = 'destination-out'
    for (const cx of [0.17, 0.5, 0.83]) {
      ctx.beginPath()
      ctx.arc(cx * 1024, 256, 0.148 * 1024, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
  })
}

/** 显卡侧面型号贴（近似还原，不使用官方 logo） */
export function labelTexture(text: string, sub = 'TEACHING SIMULATION'): THREE.CanvasTexture {
  return makeTexture(512, 128, (ctx) => {
    ctx.clearRect(0, 0, 512, 128)
    ctx.fillStyle = '#e6ecef'
    ctx.font = '600 46px "Segoe UI", "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 256, 52)
    ctx.fillStyle = 'rgba(230,236,239,0.4)'
    ctx.font = '400 22px "Segoe UI", sans-serif'
    if (sub) ctx.fillText(sub, 256, 96)
  })
}

/** 木桌贴图 */
export function woodTexture(): THREE.CanvasTexture {
  return makeTexture(1024, 512, (ctx) => {
    const rnd = mulberry32(19)
    ctx.fillStyle = '#7d5c42'
    ctx.fillRect(0, 0, 1024, 512)
    // 细密木纹：多层低对比波浪线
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
    // 木结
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

/** 洞洞板（工具墙） */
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
    const rnd = mulberry32(77)
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = `rgba(255,255,255,${rnd() * 0.035})`
      ctx.fillRect(rnd() * 512, rnd() * 512, 2, 2)
    }
  })
}

/** 水泥地面 */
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
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = `rgba(255,255,255,${rnd() * 0.05})`
      ctx.fillRect(rnd() * 512, rnd() * 512, 1.4, 1.4)
    }
  })
}

/** 一站式材质工厂：保证同类零件材质一致 */
export function createMaterials() {
  return {
    casePaint: new THREE.MeshStandardMaterial({ color: '#4e565d', metalness: 0.35, roughness: 0.46 }),
    shroudPaint: new THREE.MeshStandardMaterial({ color: '#30363b', metalness: 0.4, roughness: 0.55 }),
    fanBlade: new THREE.MeshStandardMaterial({ color: '#4a545e', metalness: 0.4, roughness: 0.5, side: THREE.DoubleSide }),
    steel: new THREE.MeshStandardMaterial({ color: '#b4b9be', metalness: 0.88, roughness: 0.34 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: '#5b6066', metalness: 1, roughness: 0.45 }),
    alu: new THREE.MeshStandardMaterial({ color: '#7f858b', metalness: 0.66, roughness: 0.48 }),
    copper: new THREE.MeshStandardMaterial({ color: '#b06a3b', metalness: 1, roughness: 0.28 }),
    gold: new THREE.MeshStandardMaterial({ color: '#c9a227', metalness: 1, roughness: 0.22 }),
    blackPlastic: new THREE.MeshStandardMaterial({ color: '#141618', metalness: 0.15, roughness: 0.5 }),
    pcbGreen: new THREE.MeshStandardMaterial({ color: '#1d2a26', metalness: 0.1, roughness: 0.7 }),
    darkPlastic: new THREE.MeshStandardMaterial({ color: '#262b30', metalness: 0.15, roughness: 0.58 }),
    slotPlastic: new THREE.MeshStandardMaterial({ color: '#41474d', metalness: 0.2, roughness: 0.5 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#101112', metalness: 0, roughness: 0.9 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#cfe3e6', metalness: 0, roughness: 0.02, transparent: true, opacity: 0.14,
      transmission: 0.25, thickness: 0.004, side: THREE.DoubleSide,
    }),
    emissiveBar: new THREE.MeshStandardMaterial({
      color: '#dbe9ff', emissive: new THREE.Color('#bcd6ff'), emissiveIntensity: 1.1, roughness: 0.4,
    }),
  }
}

export type PartMaterials = ReturnType<typeof createMaterials>
