import type { Handoff, Snapshot } from './types'
import type { VoucherState } from '../domain/batches'
import { voucherLabels } from '../domain/batches'
import { meta } from './workspace'

export function exportHandoff(run: Snapshot, handoff?: Handoff, voucher?: VoucherState) {
  const status = handoff ? (voucher ?? handoff.status ?? 'active') : null
  const text = JSON.stringify({
    workspace: meta.title,
    run,
    handoff: handoff ? { ...handoff, state: status, stateLabel: voucherLabels[status!] } : null,
  }, null, 2)
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }))
  const anchor = Object.assign(document.createElement('a'), {
    href: url,
    download: meta.slug + '-' + run.id.slice(0, 8) + '.json',
  })
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
