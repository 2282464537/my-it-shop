import { useEffect, useReducer, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { PHONE_APPS, initialPhoneState, phoneReducer, type PhoneAppId } from './phoneState'
import styles from './PhoneShell.module.css'

export interface PhoneAppApi {
  /** 回到主屏（App 内部的关闭 / 返回按钮用） */
  home: () => void
}

export interface PhoneAppDef {
  id: PhoneAppId
  label: string
  icon: string
  render: (api: PhoneAppApi) => ReactNode
}

export interface PhoneShellProps {
  apps: PhoneAppDef[]
  initialOpen?: boolean
  initialApp?: PhoneAppId | null
}

/**
 * 手机外壳（T23）：右下角悬浮按钮 + 可滑出的手机 + 主屏 App 启动器。
 *
 * 架构约束：本组件不依赖 Canvas / three，也不读任何业务状态——
 * 现金、库存、订单全部由各自的 App 组件通过 props 获取。
 */
export function PhoneShell({ apps, initialOpen = false, initialApp = null }: PhoneShellProps) {
  const [state, dispatch] = useReducer(phoneReducer, {
    ...initialPhoneState,
    open: initialOpen,
    app: initialOpen ? initialApp : null,
  })

  useEffect(() => {
    if (!state.open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dispatch({ type: 'CLOSE' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state.open])

  const active = state.app ? apps.find((app) => app.id === state.app) : undefined

  const content = (
    <>
      <button
        className={styles.fab}
        onClick={() => dispatch({ type: 'TOGGLE' })}
        aria-label={state.open ? '收起手机' : '打开手机'}
        aria-haspopup="dialog"
        aria-expanded={state.open}
      >
        📱 手机
      </button>

      {state.open && (
        <div className={styles.layer}>
          <section className={styles.phone} role="dialog" aria-label="手机">
            <div className={styles.statusBar}>
              <span className={styles.statusTitle}>IT 小铺</span>
              <span className={styles.statusHint}>Esc 收起</span>
              <button className={styles.closeBtn} onClick={() => dispatch({ type: 'CLOSE' })} aria-label="关闭手机">✕</button>
            </div>

            {active ? (
              <div className={styles.appView}>
                <header className={styles.appHead}>
                  <button className={styles.back} onClick={() => dispatch({ type: 'HOME' })}>← 主屏</button>
                  <span className={styles.appTitle}>{active.icon} {active.label}</span>
                </header>
                <div className={styles.appBody}>{active.render({ home: () => dispatch({ type: 'HOME' }) })}</div>
              </div>
            ) : (
              <div className={styles.home}>
                <p className={styles.homeHello}>我的 IT 小铺</p>
                <p className={styles.homeHint}>点一个 App 开始</p>
                <div className={styles.tiles}>
                  {apps.map((app) => (
                    <button
                      key={app.id}
                      className={styles.tile}
                      onClick={() => dispatch({ type: 'OPEN_APP', app: app.id })}
                    >
                      <span className={styles.tileIcon} aria-hidden>{app.icon}</span>
                      <span className={styles.tileLabel}>{app.label}</span>
                    </button>
                  ))}
                </div>
                <p className={styles.homeFoot}>采购 / 闲鱼 / 知识本 / 设置</p>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  )

  // 挂到 body：避免被 DayLoop 的 fixed 容器（.wrap）困在低层叠上下文，手机必须盖住 HUD
  return typeof document === 'undefined' ? content : createPortal(content, document.body)
}

/** 主屏图标清单（供外部校验 App 是否齐全，不参与渲染） */
export const PHONE_HOME_APPS = PHONE_APPS
