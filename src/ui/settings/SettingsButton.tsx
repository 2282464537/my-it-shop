import { useEffect, useState } from 'react'
import { SettingsPanel, type InstallPrompt } from './SettingsPanel'
import styles from './SettingsPanel.module.css'

export function SettingsButton() {
  const [open, setOpen] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null)

  useEffect(() => {
    const onInstall = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as InstallPrompt)
    }
    window.addEventListener('beforeinstallprompt', onInstall)
    return () => window.removeEventListener('beforeinstallprompt', onInstall)
  }, [])

  return (
    <>
      <button className={styles.fab} onClick={() => setOpen(true)} aria-label="打开设置" aria-haspopup="dialog">
        ⚙ 设置
      </button>
      {open && <SettingsPanel onClose={() => setOpen(false)} installPrompt={installPrompt} onInstalled={() => setInstallPrompt(null)} />}
    </>
  )
}
