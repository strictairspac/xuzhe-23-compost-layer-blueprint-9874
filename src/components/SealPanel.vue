<script setup lang="ts">
import { computed, ref } from 'vue'
import { rowTime } from '../core/workspace'
import { knownBatches, sealedBatches } from '../domain/batches'
import { useWorkspace, workspace } from '../store'

const app = useWorkspace()
const sealBatch = ref('')
const sealReason = ref('')
const sealKey = ref(crypto.randomUUID())
const error = ref('')
const sealed = computed(() => sealedBatches(app.state.seals))
const batchOptions = computed(() => knownBatches(app.state.items))
function submit() {
  error.value = workspace.seal(sealBatch.value, sealReason.value, sealKey.value)
  if (!error.value) {
    sealKey.value = crypto.randomUUID()
    sealBatch.value = ''
    sealReason.value = ''
  }
}
function undo(key: string) {
  error.value = workspace.release(key)
}
</script>

<template>
  <section class="panel">
    <div class="actions"><h2>批次封存</h2><StatusPill :tone="sealed.size ? 'warn' : 'good'">{{ sealed.size ? sealed.size + ' 批封存中' : '无封存' }}</StatusPill></div>
    <form class="form-grid" novalidate @submit.prevent="submit">
      <label class="field"><span>封存批次</span>
        <select v-model="sealBatch" :disabled="app.state.role !== 'reviewer'">
          <option value="" disabled>选择原批次或子批</option>
          <option v-for="batch in batchOptions" :key="batch" :value="batch">{{ batch }}</option>
        </select>
      </label>
      <label class="field"><span>封存原因</span><input v-model="sealReason" :disabled="app.state.role !== 'reviewer'" placeholder="如：袋内混入塑料碎片" /></label>
      <div class="actions"><AppButton primary type="submit" :disabled="app.state.role !== 'reviewer'">封存确认</AppButton>
        <small>封存后各级子批一并停用，同笔操作重试不会重复登记。</small>
      </div>
    </form>
    <p v-if="error" class="feedback" role="alert">{{ error }}</p>
    <div v-if="app.state.seals.length" class="run-list seal-list">
      <div v-for="seal in app.state.seals" :key="seal.key" class="seal-item">
        <div class="actions"><strong>{{ seal.batch }}</strong><StatusPill :tone="seal.releasedAt ? 'neutral' : 'warn'">{{ seal.releasedAt ? '已解封' : '封存中' }}</StatusPill></div>
        <small>封存范围（含各级子批）：{{ seal.scope.join('、') }}</small>
        <small>{{ seal.reason }} · {{ rowTime(seal.at) }}<template v-if="seal.releasedAt"> · 解封于 {{ rowTime(seal.releasedAt) }}</template></small>
        <div v-if="!seal.releasedAt" class="actions"><AppButton class="small-button" :disabled="app.state.role !== 'reviewer'" @click="undo(seal.key)">解封</AppButton></div>
      </div>
    </div>
  </section>
</template>
