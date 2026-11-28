import { BENCHMARK_PARTS } from '../../data/benchmark-parts'
import { shouldShowBenchmarkPanel } from './hudVisibility'
import styles from './Hud.module.css'

export function Hud({ debug = false }: { debug?: boolean }) {
  return (
    <>
      <header className={styles.header}>
        <div className={styles.brand}>
          <span className={styles.logo}>🔧</span>
          <div>
            <h1 className={styles.title}>我的IT小铺</h1>
            <p className={styles.subtitle}>MY IT SHOP · 3D 装机与维修模拟</p>
          </div>
        </div>
        <div className={styles.stageTag}>
          <span className={styles.dot} />
          {debug ? 'MVP · 日循环 · T4 放置 · 1B 换屏' : '营业中 · 装机 · 换屏'}
        </div>
      </header>

      {shouldShowBenchmarkPanel(debug) && (
      <aside className={styles.parts}>
        <div className={styles.partsHead}>
          <span>画风基准</span>
          <span className={styles.muted}>可辨识特征清单</span>
        </div>
        {BENCHMARK_PARTS.map((part) => (
          <section key={part.id} className={styles.part}>
            <div className={styles.partTitle}>
              <span>{part.label}</span>
              <span className={styles.count}>{part.features.length} 项</span>
            </div>
            <div className={styles.dims}>
              {part.dimensionsMm.length} × {part.dimensionsMm.height}
              {part.dimensionsMm.thickness ? ` × ${part.dimensionsMm.thickness}` : ''} mm
            </div>
            <ul className={styles.features}>
              {part.features.map((f) => (
                <li key={f.id}>{f.label}</li>
              ))}
            </ul>
          </section>
        ))}
      </aside>
      )}

      <footer className={styles.footer}>
        <span className={styles.muted}>教学模拟 · 非官方 · 参数为估算</span>
        <span className={styles.muted}>拖拽旋转查看细节 · 滚轮缩放</span>
      </footer>
    </>
  )
}
