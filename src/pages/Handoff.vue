<script setup lang="ts">
import { computed, ref } from 'vue'
import { exportHandoff } from '../core/exports'
import { meta, rowTime } from '../core/workspace'
import { sealedBatches, traceRun, voucherLabels, voucherState } from '../domain/batches'
import type { Snapshot } from '../core/types'
import { useWorkspace, workspace } from '../store'
import ResultPanel from '../components/ResultPanel.vue'
import SealPanel from '../components/SealPanel.vue'
import SectionHead from '../components/SectionHead.vue'

const app = useWorkspace()
const selected = ref('')
const note = ref('')
const error = ref('')
const run = computed(() => app.state.runs.find(row => row.id === selected.value) ?? app.state.runs[0])
const vouchers = computed(() => app.state.handoffs.filter(item => item.runId === run.value?.id))
const signed = computed(() => vouchers.value.find(item => item.status !== 'disabled'))
const voucher = computed(() => signed.value ?? vouchers.value[0])
const voucherTone = { active: 'good', disabled: 'neutral', pending: 'warn' } as const
const voucherStatus = computed(() => voucher.value && run.value ? voucherState(voucher.value, run.value, app.state.items) : undefined)
const sealed = computed(() => sealedBatches(app.state.seals))
const trace = computed(() => run.value ? traceRun(run.value, app.state.items) : { batches: [], missing: [] })
const blocked = computed(() => trace.value.batches.filter(batch => sealed.value.has(batch)))
function choose(id: string) {
  selected.value = id
  note.value = ''
  error.value = ''
}
function runSealed(row: Snapshot) {
  return traceRun(row, app.state.items).batches.some(batch => sealed.value.has(batch))
}
</script>

<template>
  <main>
    <SectionHead :title="meta.modules[3]" hint="检查输入快照和演算结论，签发并导出交接凭证；问题来料在此封存批次。" />
    <div v-if="run" class="work-grid">
      <div class="result-stack">
        <section class="panel"><h2>演算历史</h2><div class="run-list">
          <button v-for="row in app.state.runs" :key="row.id" class="run-choice" :aria-pressed="run.id === row.id" @click="choose(row.id)">
            <strong>{{ row.scenario }}</strong><small>{{ rowTime(row.at) }} · {{ row.inputs.length }} 条输入</small>
            <StatusPill v-if="runSealed(row)" tone="warn">涉及封存批次</StatusPill>
          </button>
        </div></section>
        <section class="panel">
          <div class="actions"><h2>交接凭证</h2><StatusPill :tone="voucherStatus ? voucherTone[voucherStatus] : 'neutral'">{{ voucherStatus ? voucherLabels[voucherStatus] : '待签发' }}</StatusPill></div>
          <template v-if="voucher">
            <p class="signed-note">{{ voucher.note }}<br /><small>{{ rowTime(voucher.at) }}</small></p>
            <p v-if="voucherStatus === 'disabled'" class="feedback" role="alert">{{ voucher.statusNote ?? '凭证已停用，原称量保留。' }}解封后须重新签发，旧凭证不能放行。</p>
            <p v-else-if="voucherStatus === 'pending'" class="feedback" role="alert">有输入查不到来料记录，凭证挂起待核，核对前不能放行。</p>
          </template>
          <template v-if="!signed">
            <p v-if="voucherStatus === 'disabled'">原凭证已停用。涉及批次全部解封后，在此重新签发。</p>
            <label class="field"><span>交接说明</span><textarea v-model="note" rows="3" :disabled="app.state.role !== 'reviewer'" /></label>
          </template>
          <p v-if="blocked.length" class="feedback" role="alert">这堆料用过封存批次 {{ blocked.join('、') }}，须全部解封后才能交接。</p>
          <p v-else-if="trace.missing.length" class="feedback" role="alert">有输入查不到来料记录，请先核对基料记录。</p>
          <div class="actions action-row">
            <AppButton v-if="!signed" primary :disabled="app.state.role !== 'reviewer'" @click="error = workspace.sign(run.id, note)">{{ meta.handoff }}</AppButton>
            <AppButton :disabled="!voucher || app.state.role === 'reader'" @click="exportHandoff(run, voucher, voucherStatus)">导出凭证</AppButton>
          </div>
          <p v-if="error" class="feedback" role="alert">{{ error }}</p>
          <p v-if="!signed && app.state.role !== 'reviewer'">请切换到复核员签发。</p>
        </section>
        <SealPanel />
      </div>
      <ResultPanel :result="run.result" />
    </div>
    <template v-else>
      <section class="empty">暂无结果。<RouterLink class="app-link" to="/workbench">前往{{ meta.modules[2] }}</RouterLink></section>
      <div class="single-stack"><SealPanel /></div>
    </template>
  </main>
</template>
