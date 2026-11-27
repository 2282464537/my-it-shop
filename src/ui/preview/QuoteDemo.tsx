import { useMemo } from 'react'
import { CPUS, GPUS, MEMS, MOTHERBOARDS, SSDS } from '../../data/parts'
import { generateOrders } from '../../game/orders'
import { QuoteScreen } from '../game/QuoteScreen'

export function QuoteDemo() {
  const order = useMemo(() => generateOrders({ day: 2, reputation: 52, seed: 5 })[0], [])
  const parts = useMemo(
    () => [
      CPUS.find((p) => p.id === 'cpu-r5-7600')!,
      GPUS.find((p) => p.id === 'gpu-rtx4060')!,
      MOTHERBOARDS.find((p) => p.id === 'mb-b650m')!,
      MEMS.find((p) => p.id === 'mem-16g-6000')!,
      SSDS.find((p) => p.id === 'ssd-1t-pcie4')!,
    ],
    [],
  )
  const cost = parts.reduce((s, p) => s + p.price, 0)
  return (
    <QuoteScreen
      customer={order.customer}
      order={order}
      partsCost={cost}
      costLines={parts.map((p) => ({ label: p.category.toUpperCase() + ' ' + p.model, amount: p.price }))}
      reputation={52}
      onAccept={() => {}}
      onReject={() => {}}
    />
  )
}
