import type { Handoff, Item, Seal, Snapshot } from '../core/types'

export type VoucherState = 'active' | 'disabled' | 'pending'

function batchOf(item: Item): string {
  return String(item.values.batch ?? '').trim()
}

function originOf(item: Item): string {
  return String(item.values.origin ?? '').trim()
}

/** 批次 → 原批次的映射；原批次本身以空串为父。 */
export function batchGraph(items: Item[]): Map<string, string> {
  const graph = new Map<string, string>()
  for (const item of items) {
    const batch = batchOf(item)
    if (!batch) continue
    if (!graph.has(batch)) graph.set(batch, originOf(item))
  }
  for (const item of items) {
    const origin = originOf(item)
    if (origin && !graph.has(origin)) graph.set(origin, '')
  }
  return graph
}

/** 全部已知批次号（含只作为原批次出现、尚未称重登记的）。 */
export function knownBatches(items: Item[]): string[] {
  return [...batchGraph(items).keys()].sort((a, b) => a.localeCompare(b, 'zh-CN'))
}

/** 封存批次及其各级子批（传递闭包，含自身）。 */
export function descendantsOf(items: Item[], root: string): string[] {
  const children = new Map<string, string[]>()
  for (const [batch, origin] of batchGraph(items)) {
    if (!origin) continue
    children.set(origin, [...(children.get(origin) ?? []), batch])
  }
  const scope: string[] = []
  const queue = [root]
  const seen = new Set(queue)
  while (queue.length) {
    const batch = queue.shift()!
    scope.push(batch)
    for (const child of children.get(batch) ?? []) {
      if (seen.has(child)) continue
      seen.add(child)
      queue.push(child)
    }
  }
  return scope
}

/** 仍处于封存状态（未解封）的批次集合。 */
export function sealedBatches(seals: Seal[]): Set<string> {
  const sealed = new Set<string>()
  for (const seal of seals) {
    if (seal.releasedAt) continue
    for (const batch of seal.scope) sealed.add(batch)
  }
  return sealed
}

/** 演算快照引用的记录 id；旧快照从输入文本末段回解析。 */
export function runInputIds(run: Snapshot): string[] {
  if (Array.isArray(run.inputIds)) return run.inputIds
  return run.inputs.map(input => input.slice(input.lastIndexOf(' · ') + 3).trim()).filter(Boolean)
}

export type RunTrace = { batches: string[]; missing: string[] }

/** 追溯一堆（一次演算）用到的批次；missing 列出查不到来料的输入。 */
export function traceRun(run: Snapshot, items: Item[]): RunTrace {
  const byId = new Map(items.map(item => [item.id, item]))
  const batches: string[] = []
  const missing: string[] = []
  for (const id of runInputIds(run)) {
    const item = byId.get(id)
    const batch = item ? batchOf(item) : ''
    if (!item || !batch) missing.push(id)
    else if (!batches.includes(batch)) batches.push(batch)
  }
  return { batches, missing }
}

/** 凭证有效状态：停用 > 挂起待核 > 有效。停用为封存时落库的终态，挂起为来料查不到的派生态。 */
export function voucherState(handoff: Handoff, run: Snapshot | undefined, items: Item[]): VoucherState {
  if (handoff.status === 'disabled') return 'disabled'
  if (!run || traceRun(run, items).missing.length) return 'pending'
  return 'active'
}

export const voucherLabels: Record<VoucherState, string> = {
  active: '已签发',
  disabled: '已停用',
  pending: '挂起待核',
}
