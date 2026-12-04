import { fields, seedRecords } from '../domain/records'
import { controls } from '../domain/controls'
import { readState, writeState } from './storage'
import { evaluate } from '../domain/analysis'
import { descendantsOf, sealedBatches, traceRun } from '../domain/batches'
import { validateFields } from './validation'
import type { Item, Parameters, Role, Seal, Snapshot, State } from './types'

export function createWorkspace() {
  let current: State = readState() ?? { items: structuredClone(seedRecords), runs: [], handoffs: [], seals: [], role: 'operator' }
  const observers = new Set<() => void>()

  function commit(next: State) {
    const error = writeState(next)
    if (!error) {
      current = next
      for (const refresh of observers) refresh()
    }
    return error
  }

  return {
    state: () => current,
    subscribe(refresh: () => void) {
      observers.add(refresh)
      return () => { observers.delete(refresh) }
    },
    role(role: Role) { return commit({ ...current, role }) },
    save(source: Item) {
      if (current.role !== 'operator') return '当前身份仅可查看原始记录。'
      const item = { ...source, name: source.name.trim(), group: source.group.trim(), values: { ...source.values } }
      if (!item.name || !item.group) return '请填写记录名称和分组。'
      const error = validateFields(fields, item.values)
      if (error) return error
      if (!item.id) return commit({ ...current, items: [...current.items, { ...item, id: crypto.randomUUID() }] })
      return commit({ ...current, items: current.items.map(existing => existing.id === item.id ? item : existing) })
    },
    remove(id: string) {
      if (current.role !== 'operator') return '当前身份仅可查看原始记录。'
      return commit({ ...current, items: current.items.filter(item => item.id !== id) })
    },
    run(parameters: Parameters, scenario: string, selected: string[]) {
      if (current.role === 'reader') return '访客仅可查看已有结论。'
      const items = current.items.filter(item => selected.includes(item.id))
      if (!items.length) return '请至少选择一条记录。'
      const error = validateFields(controls, parameters)
      if (error) return error
      try {
        const run: Snapshot = {
          id: crypto.randomUUID(),
          at: new Date().toISOString(),
          scenario,
          parameters: { ...parameters },
          inputs: items.map(item => item.name + ' · ' + item.id),
          inputIds: items.map(item => item.id),
          result: evaluate(items, parameters),
        }
        return commit({ ...current, runs: [run, ...current.runs] })
      } catch {
        return '演算未完成，请检查当前输入和参数。'
      }
    },
    sign(runId: string, note: string) {
      if (current.role !== 'reviewer') return '请切换到复核员后签发。'
      if (!note.trim()) return '请填写交接说明。'
      const run = current.runs.find(row => row.id === runId)
      if (!run) return '这份演算记录已经不存在。'
      if (current.handoffs.some(handoff => handoff.runId === runId && handoff.status !== 'disabled')) return '这份记录已签发。'
      const trace = traceRun(run, current.items)
      if (trace.missing.length) return '这份记录有来料查不到的输入，请先核对基料记录再签发。'
      const blocked = trace.batches.filter(batch => sealedBatches(current.seals).has(batch))
      if (blocked.length) return `这堆料用过封存批次 ${blocked.join('、')}，须等涉及批次全部解封后才能交接。`
      const handoffs = [{ runId, at: new Date().toISOString(), note: note.trim(), status: 'active' as const }, ...current.handoffs]
      return commit({ ...current, handoffs })
    },
    seal(batch: string, reason: string, key: string) {
      if (current.role !== 'reviewer') return '请切换到复核员后封存。'
      const target = batch.trim()
      if (!target) return '请填写要封存的批次号。'
      if (!reason.trim()) return '请填写封存原因。'
      if (current.seals.some(seal => seal.key === key)) return ''
      if (current.seals.some(seal => !seal.releasedAt && seal.scope.includes(target))) return '该批次已在封存中，无需重复登记。'
      const scope = descendantsOf(current.items, target)
      const seal: Seal = { key, batch: target, scope, reason: reason.trim(), at: new Date().toISOString(), releasedAt: null }
      const handoffs = current.handoffs.map(handoff => {
        if (handoff.status === 'disabled') return handoff
        const run = current.runs.find(row => row.id === handoff.runId)
        if (!run) return handoff
        const trace = traceRun(run, current.items)
        if (trace.missing.length || !trace.batches.some(entry => scope.includes(entry))) return handoff
        return { ...handoff, status: 'disabled' as const, statusNote: `批次 ${target} 封存，原称量保留，凭证停用。`, disabledBy: key }
      })
      return commit({ ...current, seals: [seal, ...current.seals], handoffs })
    },
    release(key: string) {
      if (current.role !== 'reviewer') return '请切换到复核员后解封。'
      const seal = current.seals.find(entry => entry.key === key)
      if (!seal) return '找不到这笔封存登记。'
      if (seal.releasedAt) return ''
      const seals = current.seals.map(entry => entry.key === key ? { ...entry, releasedAt: new Date().toISOString() } : entry)
      return commit({ ...current, seals })
    },
  }
}

export const workspace = createWorkspace()
