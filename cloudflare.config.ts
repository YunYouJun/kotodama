import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'kotodama',
    compatibilityDate: '2026-11-28',
    workersDev: true,
    assets: {
      htmlHandling: 'drop-trailing-slash',
      notFoundHandling: 'single-page-application',
    },
    domains: [
      'kotodama.yunyoujun.cn',
      'kotodama.elpsy.cn',
    ],
  },
})
