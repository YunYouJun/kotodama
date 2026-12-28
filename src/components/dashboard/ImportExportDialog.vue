<script lang="ts" setup>
import type { WalineImportDumpPayload, YunleImportResult } from '~/providers'
import YlfBadge from '@yunlefun/vue/components/YlfBadge.vue'
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfDialog from '@yunlefun/vue/components/YlfDialog.vue'
import { toast } from '~/composables/toast'
import { normalizeWalineImportDump } from '~/providers/yunle'
import { useCommentStore } from '~/stores/comment'

const { t } = useI18n()
const commentStore = useCommentStore()

const open = ref(false)
const targetSpaceKey = ref('')
const fileInputRef = ref<HTMLInputElement | null>(null)
const selectedFileName = ref('')
const parsedDump = ref<WalineImportDumpPayload | null>(null)
const previewResult = ref<YunleImportResult | null>(null)
const importResult = ref<YunleImportResult | null>(null)
const errorMessage = ref('')
const previewing = ref(false)
const importing = ref(false)
const exporting = ref(false)

const ownerSpaces = computed(() =>
  commentStore.spaces.filter(space => space.role === 'owner'),
)

watch(open, (isOpen) => {
  if (!isOpen)
    return
  errorMessage.value = ''
  importResult.value = null
  const preferred = commentStore.selectedSpaceKey
  if (preferred && ownerSpaces.value.some(s => s.spaceKey === preferred))
    targetSpaceKey.value = preferred
  else
    targetSpaceKey.value = ownerSpaces.value[0]?.spaceKey || ''
})

watch(targetSpaceKey, () => {
  if (parsedDump.value && targetSpaceKey.value && open.value)
    void runDryRun(parsedDump.value)
})

function resetFileSelection() {
  selectedFileName.value = ''
  parsedDump.value = null
  previewResult.value = null
  importResult.value = null
  errorMessage.value = ''
  if (fileInputRef.value)
    fileInputRef.value.value = ''
}

function formatImportError(err: unknown): string {
  const code = err instanceof Error
    ? err.message
    : ''
  if (code === 'INVALID_JSON_OBJECT' || code === 'MISSING_COMMENT_ARRAY')
    return t('import_export.invalid_file')
  return code || t('import_export.action_failed')
}

async function runDryRun(dump: WalineImportDumpPayload) {
  if (!targetSpaceKey.value)
    return
  previewing.value = true
  errorMessage.value = ''
  importResult.value = null
  try {
    previewResult.value = await commentStore.importWalineDump(targetSpaceKey.value, dump, { dryRun: true })
  }
  catch (err) {
    previewResult.value = null
    errorMessage.value = formatImportError(err)
  }
  finally {
    previewing.value = false
  }
}

async function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement | null
  const file = input?.files?.[0]
  if (!file)
    return
  selectedFileName.value = file.name
  previewResult.value = null
  importResult.value = null
  errorMessage.value = ''

  try {
    const text = await file.text()
    const raw = JSON.parse(text) as unknown
    const normalized = normalizeWalineImportDump(raw)
    parsedDump.value = normalized
    await runDryRun(normalized)
  }
  catch (err) {
    parsedDump.value = null
    errorMessage.value = err instanceof SyntaxError
      ? t('import_export.invalid_json')
      : formatImportError(err)
  }
}

async function confirmImport() {
  if (!parsedDump.value || !targetSpaceKey.value || importing.value)
    return
  importing.value = true
  errorMessage.value = ''
  try {
    const result = await commentStore.importWalineDump(targetSpaceKey.value, parsedDump.value, { dryRun: false })
    importResult.value = result
    previewResult.value = result
    toast.success(t('import_export.import_success', {
      inserted: result.commentsInserted,
      skipped: result.commentsSkipped,
    }))
    await Promise.all([
      commentStore.fetchSpaces(),
      commentStore.fetchCommentList(),
    ])
  }
  catch (err) {
    errorMessage.value = formatImportError(err)
  }
  finally {
    importing.value = false
  }
}

async function handleExport() {
  if (!targetSpaceKey.value || exporting.value)
    return
  exporting.value = true
  errorMessage.value = ''
  try {
    const payload = await commentStore.exportSpace(targetSpaceKey.value)
    const blob = new Blob([
      JSON.stringify(payload, null, 2),
    ], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const dateStamp = new Date().toISOString().slice(0, 10)
    const safeKey = targetSpaceKey.value.replace(/[^\w-]+/g, '-')
    const link = document.createElement('a')
    link.href = url
    link.download = `${safeKey}-comments-export-${dateStamp}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.success(t('import_export.export_success'))
  }
  catch (err) {
    errorMessage.value = formatImportError(err)
  }
  finally {
    exporting.value = false
  }
}
</script>

<template>
  <YlfDialog
    v-if="commentStore.capabilities.importExport && ownerSpaces.length > 0"
    v-model:open="open"
    :title="t('import_export.title')"
    :description="t('import_export.description')"
    :close-label="t('button.close')"
  >
    <template #trigger>
      <YlfButton variant="secondary" size="sm">
        <template #icon>
          <span class="i-ri-arrow-up-down-line" />
        </template>
        {{ t('import_export.trigger') }}
      </YlfButton>
    </template>

    <div class="text-left space-y-4">
      <div class="space-y-1.5">
        <label class="block text-xs text-fg-muted font-medium" for="ylc-import-space">
          {{ t('dashboard.space') }}
        </label>
        <select
          id="ylc-import-space"
          v-model="targetSpaceKey"
          class="h-9 w-full border border-border rounded-ylf-sm bg-surface px-3 text-sm text-fg"
        >
          <option v-for="space in ownerSpaces" :key="space.id" :value="space.spaceKey">
            {{ space.name }} ({{ space.spaceKey }})
          </option>
        </select>
      </div>

      <div class="border border-border rounded-ylf-sm bg-surface-inset/50 p-3.5 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p class="text-sm text-fg font-medium">
              {{ t('import_export.import_title') }}
            </p>
            <p class="text-xs text-fg-muted">
              {{ t('import_export.import_hint') }}
            </p>
          </div>
          <YlfButton
            v-if="selectedFileName"
            variant="ghost"
            size="sm"
            @click="resetFileSelection"
          >
            {{ t('button.clear') }}
          </YlfButton>
        </div>

        <input
          ref="fileInputRef"
          type="file"
          accept=".json,application/json"
          class="block w-full text-xs text-fg-muted file:mr-3 file:cursor-pointer file:border file:border-border file:rounded-ylf-sm file:bg-surface file:px-3 file:py-1.5 file:text-xs file:text-fg file:font-medium hover:file:bg-bg-soft"
          @change="handleFileChange"
        >

        <p v-if="previewing" class="flex items-center gap-2 text-xs text-fg-muted">
          <span class="i-ri-loader-4-line animate-spin" />
          <span>{{ t('import_export.previewing') }}</span>
        </p>

        <div v-if="previewResult && !previewing" class="border border-border rounded-ylf-sm bg-surface p-3 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs text-fg font-medium">
              {{ importResult ? t('import_export.result_title') : t('import_export.preview_title') }}
            </span>
            <YlfBadge :variant="importResult ? 'success' : 'neutral'">
              {{ importResult ? t('import_export.applied') : t('import_export.dry_run') }}
            </YlfBadge>
          </div>
          <dl class="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            <div class="flex justify-between gap-2">
              <dt class="text-fg-muted">
                {{ t('import_export.stat_total') }}
              </dt>
              <dd class="text-fg font-mono">
                {{ previewResult.stats.totalComments }}
              </dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-fg-muted">
                {{ t('import_export.stat_approved') }}
              </dt>
              <dd class="text-fg font-mono">
                {{ previewResult.stats.approvedComments }}
              </dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-fg-muted">
                {{ t('import_export.stat_waiting') }}
              </dt>
              <dd class="text-fg font-mono">
                {{ previewResult.stats.waitingComments }}
              </dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-fg-muted">
                {{ t('import_export.stat_spam') }}
              </dt>
              <dd class="text-fg font-mono">
                {{ previewResult.stats.spamComments }}
              </dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-fg-muted">
                {{ t('import_export.stat_threads') }}
              </dt>
              <dd class="text-fg font-mono">
                {{ previewResult.stats.totalThreads }}
              </dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-fg-muted">
                {{ t('import_export.stat_aliases') }}
              </dt>
              <dd class="text-fg font-mono">
                {{ previewResult.stats.totalAliases }}
              </dd>
            </div>
            <div v-if="importResult" class="flex justify-between gap-2">
              <dt class="text-fg-muted">
                {{ t('import_export.stat_inserted') }}
              </dt>
              <dd class="text-fg font-mono">
                {{ importResult.commentsInserted }}
              </dd>
            </div>
            <div v-if="importResult" class="flex justify-between gap-2">
              <dt class="text-fg-muted">
                {{ t('import_export.stat_skipped') }}
              </dt>
              <dd class="text-fg font-mono">
                {{ importResult.commentsSkipped }}
              </dd>
            </div>
          </dl>
        </div>

        <div class="flex justify-end">
          <YlfButton
            variant="primary"
            size="sm"
            :disabled="!parsedDump || !previewResult || previewing || importing"
            :loading="importing"
            @click="confirmImport"
          >
            {{ t('import_export.confirm_import') }}
          </YlfButton>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 border border-border rounded-ylf-sm bg-surface-inset/50 p-3.5">
        <div>
          <p class="text-sm text-fg font-medium">
            {{ t('import_export.export_title') }}
          </p>
          <p class="text-xs text-fg-muted">
            {{ t('import_export.export_hint') }}
          </p>
        </div>
        <YlfButton
          variant="secondary"
          size="sm"
          :disabled="!targetSpaceKey || exporting"
          :loading="exporting"
          @click="handleExport"
        >
          <template #icon>
            <span v-if="!exporting" class="i-ri-download-2-line" />
          </template>
          {{ t('import_export.export_button') }}
        </YlfButton>
      </div>

      <p v-if="errorMessage" class="rounded-ylf-sm bg-danger-soft px-3 py-2 text-xs text-danger" role="alert">
        {{ errorMessage }}
      </p>
    </div>
  </YlfDialog>
</template>
