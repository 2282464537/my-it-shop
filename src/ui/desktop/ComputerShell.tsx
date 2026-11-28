import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import styles from './ComputerShell.module.css'

export type ComputerAppId = 'purchase' | 'flea' | 'staff' | 'recycle'

export interface ComputerAppApi {
  home: () => void
}

export interface ComputerAppDef {
  id: ComputerAppId
  label: string
  icon: string
  render: (api: ComputerAppApi) => ReactNode
}

const COMPUTER_APP_IDS: ComputerAppId[] = ['purchase', 'flea', 'staff', 'recycle']

export function isComputerAppId(value: string | null | undefined): value is ComputerAppId {
  return COMPUTER_APP_IDS.includes(value as ComputerAppId)
}

export interface ComputerShellProps {
  apps: ComputerAppDef[]
  initialOpen?: boolean
  initialApp?: ComputerAppId | null
}

/**
 * 电脑入口（T25）：右下角「💻 电脑」按钮 + 桌面窗口。
 * 和手机一样只是容器；采购/闲鱼 App 与手机复用同一批组件。
 */
export function ComputerShell({ apps, initialOpen = false, initialApp = null }: ComputerShellProps) {
  const [open, setOpen] = useState(initialOpen)
  const [app, setApp] = useState<ComputerAppId | null>(initialOpen ? initialApp : null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); setApp(null) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const active = app ? apps.find((a) => a.id === app) : undefined

  const content = (
    <>
      <button
        className={styles.fab}
        onClick={() => { setOpen((v) => !v); setApp(null) }}
        aria-label={open ? '关闭电脑' : '打开电脑'}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        💻 电脑
      </button>

      {open && (
        <div className={styles.layer}>
          <section className={styles.window} role="dialog" aria-label="电脑">
            <header className={styles.titleBar}>
              <span className={styles.title}>💻 我的 IT 小铺 · 电脑</span>
              <span className={styles.escHint}>Esc 关闭</span>
              <button className={styles.closeBtn} onClick={() => { setOpen(false); setApp(null) }} aria-label="关闭电脑">✕</button>
            </header>
            <div className={styles.body}>
              <nav className={styles.sidebar} aria-label="电脑 App">
                <button className={app === null ? styles.sideOn : styles.side} onClick={() => setApp(null)}>
                  <span className={styles.sideIcon}>🖥️</span><span>桌面</span>
                </button>
                {apps.map((item) => (
                  <button
                    key={item.id}
                    className={app === item.id ? styles.sideOn : styles.side}
                    onClick={() => setApp(item.id)}
                  >
                    <span className={styles.sideIcon}>{item.icon}</span><span>{item.label}</span>
                  </button>
                ))}
              </nav>
              <div className={styles.content}>
                {active ? (
                  <div className={styles.appView}>
                    <header className={styles.appHead}>
                      <span>{active.icon} {active.label}</span>
                      <button className={styles.back} onClick={() => setApp(null)}>← 桌面</button>
                    </header>
                    <div className={styles.appBody}>{active.render({ home: () => setApp(null) })}</div>
                  </div>
                ) : (
                  <div className={styles.desktop}>
                    <h2>我的 IT 小铺</h2>
                    <p>点左侧图标打开 App：采购 / 闲鱼 / 员工 / 回收。</p>
                    <p className={styles.desktopHint}>采购与手机上是同一套界面、同一份在途数据。</p>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  )

  return typeof document === 'undefined' ? content : createPortal(content, document.body)
}
