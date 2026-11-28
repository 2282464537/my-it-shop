import { useEffect, useRef, useState } from 'react'
import { exportBundle, importBundle, resetAllSaves } from '../../game/saveBundle'
import { loadDayState } from '../../game/daySaves'
import { useSettings, type QualityMode } from '../../game/settings'
import { useQuality } from '../../three/qualityStore'
import styles from './SettingsPanel.module.css'

export interface InstallPrompt extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function SettingsPanel({ onClose, installPrompt, onInstalled, embedded = false }: { onClose: () => void; installPrompt: InstallPrompt | null; onInstalled: () => void; embedded?: boolean }) {
  const s = useSettings()
  const closeRef = useRef<HTMLButtonElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState('')
  const [lastEnding, setLastEnding] = useState<{ title: string; brief: string; day: number } | null>(null)

  useEffect(() => {
    void loadDayState().then((s) => setLastEnding(s?.lastEnding ?? null))
  }, [])

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const changeQuality = (q: QualityMode) => {
    s.setQuality(q)
    useQuality.getState().reset()
  }

  const doExport = async () => {
    try {
      const text = await exportBundle()
      const blob = new Blob([text], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'it-shop-save-' + new Date().toISOString().slice(0, 10) + '.json'
      a.click()
      URL.revokeObjectURL(url)
      setStatus('已导出存档文件')
    } catch {
      setStatus('导出失败：浏览器可能禁用了下载')
    }
  }

  const doImport = async (file: File) => {
    try {
      const text = await file.text()
      const result = await importBundle(text)
      if (result === 'ok') {
        setStatus('导入成功，正在刷新…')
        setTimeout(() => window.location.reload(), 500)
      } else {
        setStatus(result === 'bad-game' ? '游戏档损坏，未导入' : '不是本游戏的存档包')
      }
    } catch {
      setStatus('导入失败：文件读取失败')
    }
  }

  const doReset = async () => {
    if (!window.confirm('确定重置全部存档？日循环进度与翻车收藏都会清空。')) return
    await resetAllSaves()
    setStatus('已重置，正在刷新…')
    setTimeout(() => window.location.reload(), 400)
  }

  const doInstall = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    setStatus(choice.outcome === 'accepted' ? '已开始安装' : '已取消安装')
    onInstalled()
  }

  const panel = (
    <section className={embedded ? styles.panel + ' ' + styles.embedded : styles.panel} role="dialog" aria-modal={!embedded} aria-label="游戏设置">
        <header className={styles.head}>
          <h2>设置</h2>
          <button ref={closeRef} className={styles.close} onClick={onClose} aria-label="关闭设置">关闭</button>
        </header>

        <div className={styles.group}>
          <h3>声音</h3>
          <label className={styles.check}>
            <input type="checkbox" checked={s.muted} onChange={(e) => s.setMuted(e.target.checked)} />
            静音
          </label>
          <label className={styles.range}>
            <span>音量 {Math.round(s.volume * 100)}%</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(s.volume * 100)}
              onChange={(e) => s.setVolume(Number(e.target.value) / 100)}
              aria-label="音量"
            />
          </label>
        </div>

        <div className={styles.group}>
          <h3>显示与动效</h3>
          <label className={styles.check}>
            <input type="checkbox" checked={s.reducedMotion} onChange={(e) => s.setReducedMotion(e.target.checked)} />
            减少动效（跳过放置/拆机动画）
          </label>
          <label className={styles.check}>
            <input type="checkbox" checked={s.highContrast} onChange={(e) => s.setHighContrast(e.target.checked)} />
            高对比度文字与边框
          </label>
          <label className={styles.select}>
            <span>画质</span>
            <select value={s.quality} onChange={(e) => changeQuality(e.target.value as QualityMode)}>
              <option value="auto">自动（低帧时降档）</option>
              <option value="high">高画质</option>
              <option value="perf">性能模式</option>
            </select>
          </label>
        </div>

        {lastEnding && (
          <div className={styles.group}>
            <h3>上次结局</h3>
            <p className={styles.hint}><b>{lastEnding.title}</b>（第 {lastEnding.day} 天）</p>
            <p className={styles.hint}>{lastEnding.brief}</p>
          </div>
        )}

        <div className={styles.group}>
          <h3>存档</h3>
          <div className={styles.row}>
            <button onClick={doExport}>导出存档</button>
            <button onClick={() => fileRef.current?.click()}>导入存档</button>
          </div>
          <button className={styles.danger} onClick={doReset}>重置全部存档</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void doImport(file)
              e.target.value = ''
            }}
          />
          {status && <p className={styles.status} role="status">{status}</p>}
        </div>

        <div className={styles.group}>
          <h3>知识</h3>
          <button onClick={() => { onClose(); window.location.assign('?ui=knowledge') }}>打开知识本</button>
          <p className={styles.hint}>13 张技术知识卡按标签分组，点开即已读；已读状态存进日存档。</p>
        </div>

        <div className={styles.group}>
          <h3>键盘 / 无障碍</h3>
          <p className={styles.hint}>Tab 切换焦点，Enter 或空格确认；Esc 关闭本面板。主要操作均有按钮，不依赖拖拽。</p>
          <p className={styles.hint}>触屏按钮最小 44px；高对比度开关可加强文字与边框对比。</p>
        </div>

        {installPrompt && (
          <div className={styles.group}>
            <h3>安装</h3>
            <button onClick={doInstall}>安装到桌面（PWA）</button>
            <p className={styles.hint}>安装后可离线打开主界面；存档保存在本机。</p>
          </div>
        )}
    </section>
  )
  if (embedded) return panel
  return (
    <div className={styles.scrim} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      {panel}
    </div>
  )
}
