import { useMemo } from 'react'
import { simulateManySeeds } from '../../game/sim10'
import styles from './CurvePage.module.css'

const W = 1160
const H = 420
const PAD = { left: 64, right: 24, top: 24, bottom: 46 }

function scale(x: number, min: number, max: number, size: number): number {
  if (max === min) return 0
  return ((x - min) / (max - min)) * size
}

export function CurvePage() {
  const { stats } = useMemo(() => simulateManySeeds(20, 10), [])
  const profits = stats.map((s) => s.median.profit)
  const p10 = stats.map((s) => s.p10.profit)
  const worst = stats.map((s) => s.worst.profit)
  const all = [...profits, ...p10, ...worst, 0]
  const minY = Math.min(...all)
  const maxY = Math.max(...all)
  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (stats.length === 1 ? plotW / 2 : (i / (stats.length - 1)) * plotW)
  const y = (v: number) => PAD.top + plotH - scale(v, minY, maxY, plotH)
  const line = (values: number[]) => values.map((v, i) => (i === 0 ? 'M' : 'L') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ')
  const midAvg = stats.slice(2, 5).reduce((s, r) => s + r.median.profit, 0) / 3
  const lateAvg = stats.slice(5, 10).reduce((s, r) => s + r.median.profit, 0) / 5
  const drop = midAvg > 0 ? ((midAvg - lateAvg) / midAvg) * 100 : 0

  return (
    <div className={styles.wrap}>
      <section className={styles.panel} aria-label="多种子难度曲线">
        <header className={styles.head}>
          <h2>20 种子 · 10 天难度曲线</h2>
          <p className={styles.sub}>
            第 3–5 天中位日利润 ¥{Math.round(midAvg)} → 第 6–10 天 ¥{Math.round(lateAvg)}（降幅 {drop.toFixed(0)}%）
          </p>
        </header>
        <svg viewBox={0 + ' ' + 0 + ' ' + W + ' ' + H} className={styles.chart} role="img" aria-label="难度曲线折线图">
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const value = minY + (maxY - minY) * t
            const yy = y(value)
            return (
              <g key={t}>
                <line x1={PAD.left} x2={W - PAD.right} y1={yy} y2={yy} className={styles.grid} />
                <text x={PAD.left - 10} y={yy + 4} className={styles.axis} textAnchor="end">¥{Math.round(value)}</text>
              </g>
            )
          })}
          <line x1={PAD.left} x2={W - PAD.right} y1={y(0)} y2={y(0)} className={styles.zero} />
          <path d={line(worst)} className={styles.worstLine} />
          <path d={line(p10)} className={styles.p10Line} />
          <path d={line(profits)} className={styles.medianLine} />
          {stats.map((s, i) => (
            <g key={s.day}>
              <circle cx={x(i)} cy={y(s.median.profit)} r={4} className={styles.dot} />
              <text x={x(i)} y={H - PAD.bottom + 20} className={styles.axis} textAnchor="middle">第 {s.day} 天</text>
            </g>
          ))}
          <line x1={x(4.5)} x2={x(4.5)} y1={PAD.top} y2={H - PAD.bottom} className={styles.marker} />
          <text x={x(4.5) + 8} y={PAD.top + 14} className={styles.markerText}>第 6 天：房租上调</text>
        </svg>
        <div className={styles.legend}>
          <span><i className={styles.lgMedian} />中位日利润</span>
          <span><i className={styles.lgP10} />第 10 百分位</span>
          <span><i className={styles.lgWorst} />最差种子</span>
        </div>
        <table className={styles.table}>
          <thead>
            <tr><th>天</th><th>接单中位</th><th>营收中位</th><th>固定成本</th><th>利润中位</th><th>利润 P10</th><th>利润最差</th><th>固定占比</th></tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.day}>
                <td>{s.day}</td>
                <td>{Math.round(s.median.accepted)}</td>
                <td>¥{s.median.income}</td>
                <td>¥{s.median.fixed}</td>
                <td className={s.median.profit >= 0 ? styles.pos : styles.neg}>¥{Math.round(s.median.profit)}</td>
                <td>¥{Math.round(s.p10.profit)}</td>
                <td>¥{Math.round(s.worst.profit)}</td>
                <td>{(s.fixedRatio * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
