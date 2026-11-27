<script lang="ts" setup>
import YlfTooltip from '@yunlefun/vue/components/YlfTooltip.vue'
import { UAParser } from 'ua-parser-js'

const props = defineProps<{
  ua?: string
  os?: string
  browser?: string
}>()

const parsed = computed(() => {
  const parser = new UAParser(props.ua || '')
  const osResult = parser.getOS()
  const browserResult = parser.getBrowser()
  const deviceResult = parser.getDevice()
  const cpuResult = parser.getCPU()

  return {
    systemName: (osResult.name || props.os || '').toLowerCase(),
    browserName: (browserResult.name || props.browser || '').toLowerCase(),
    deviceName: (deviceResult.vendor || '').toLowerCase(),
    deviceLabel: [deviceResult.vendor, deviceResult.model].filter(Boolean).join(' '),
    deviceType: deviceResult.type,
    cpuName: cpuResult.architecture || '',
  }
})
</script>

<template>
  <div
    v-if="parsed.systemName || parsed.browserName || parsed.deviceName || parsed.cpuName"
    class="flex flex-wrap items-center gap-1.5 pt-0.5"
  >
    <YlfTooltip v-if="parsed.systemName" :content="parsed.systemName">
      <span class="inline-flex items-center gap-1 border border-border rounded-ylf-xs bg-surface-inset px-1.5 py-0.5 text-xs text-fg-muted">
        <span v-if="parsed.systemName.includes('windows')" class="i-ri-windows-line text-[#0078d7]" />
        <span v-else-if="parsed.systemName.includes('mac os')" class="i-ri-mac-line text-fg-muted" />
        <span v-else-if="parsed.systemName.includes('linux')" class="i-simple-icons-linux text-[#0b57a4]" />
        <span v-else-if="parsed.systemName.includes('android')" class="i-ri-android-line text-[#65a30d]" />
        <span v-else-if="parsed.systemName.includes('ios')" class="i-ri-apple-line text-fg" />
        <span v-else>{{ parsed.systemName }}</span>
      </span>
    </YlfTooltip>

    <YlfTooltip v-if="parsed.browserName" :content="parsed.browserName">
      <span class="inline-flex items-center gap-1 border border-border rounded-ylf-xs bg-surface-inset px-1.5 py-0.5 text-xs text-fg-muted">
        <span v-if="parsed.browserName.includes('chrome')" class="i-ri-chrome-line text-[#eab308]" />
        <span v-else-if="parsed.browserName.includes('safari')" class="i-ri-safari-line text-[#006cff]" />
        <span v-else-if="parsed.browserName.includes('firefox')" class="i-ri-firefox-line text-[#e66000]" />
        <span v-else-if="parsed.browserName.includes('edge')" class="i-ri-edge-new-line text-[#0078d7]" />
        <span v-else class="i-ri-window-line" />
      </span>
    </YlfTooltip>

    <YlfTooltip v-if="parsed.deviceName" :content="parsed.deviceLabel">
      <span class="inline-flex items-center gap-1 border border-border rounded-ylf-xs bg-surface-inset px-1.5 py-0.5 text-xs text-fg-muted">
        <span v-if="parsed.deviceName === 'xiaomi'" class="i-simple-icons-xiaomi text-[#fd4900]" />
        <span v-else-if="parsed.deviceType === 'tablet'" class="i-ri-tablet-line" />
        <span v-else class="i-ri-smartphone-line" />
      </span>
    </YlfTooltip>

    <YlfTooltip v-if="parsed.cpuName" :content="parsed.cpuName">
      <span class="inline-flex items-center gap-1 border border-border rounded-ylf-xs bg-surface-inset px-1.5 py-0.5 text-xs text-fg-muted">
        <span class="i-ri-cpu-line" />
      </span>
    </YlfTooltip>
  </div>
</template>
