import { config } from '~/config'

const EMAIL_RE = /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/

/**
 * Validate username/email against optional allowlist config.
 */
export function validUsername(name: string): boolean {
  const trimmed = name.trim()
  if (!trimmed)
    return false
  if (config.enableValid)
    return config.validUsernames.includes(trimmed)
  return true
}

/**
 * Normalize and validate a Waline server base URL (HTTP/HTTPS without query or hash).
 */
export function normalizeServerUrl(value: string): string {
  const trimmed = value.trim()
  if (!trimmed)
    return ''

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')
      return ''
    if (parsed.search || parsed.hash)
      return ''
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '')
  }
  catch {
    return ''
  }
}

/**
 * Check whether a string is a valid HTTP or HTTPS URL.
 */
export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim())
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  }
  catch {
    return false
  }
}

/**
 * Resolve an untrusted URL or relative path to a safe HTTP(S) href.
 * When `baseUrl` is provided, relative paths stay pinned to `baseUrl`'s origin.
 */
export function toSafeHttpUrl(raw?: string | null, baseUrl?: string): string | undefined {
  const trimmed = (raw || '').trim()
  if (!trimmed)
    return undefined

  try {
    if (baseUrl) {
      const base = new URL(baseUrl.trim())
      if (base.protocol !== 'http:' && base.protocol !== 'https:')
        return undefined
      // Reject protocol-relative paths (// or \\) and enforce same-origin resolution
      if (trimmed.startsWith('//') || trimmed.startsWith('\\\\') || trimmed.startsWith('/\\'))
        return undefined
      if (!/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
        const basePrefix = base.pathname.replace(/\/+$/, '')
        const hasBasePrefix = basePrefix
          && (trimmed === basePrefix || trimmed.startsWith(`${basePrefix}/`))
        const targetPath = hasBasePrefix
          ? trimmed
          : `${basePrefix}/${trimmed.replace(/^\/+/, '')}`
        const normalizedPath = targetPath.startsWith('/')
          ? targetPath
          : `/${targetPath}`
        const resolved = new URL(normalizedPath, base.origin)
        return (resolved.protocol === 'http:' || resolved.protocol === 'https:')
          && resolved.origin === base.origin
          ? resolved.href
          : undefined
      }
    }

    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      ? parsed.href
      : undefined
  }
  catch {
    return undefined
  }
}

export function validateServerUrl(value: string, t: (key: string) => string): string {
  if (!normalizeServerUrl(value))
    return t('error.server_url')
  return ''
}

export function validateUsername(value: string, t: (key: string) => string): string {
  if (!validUsername(value))
    return t('error.username')
  return ''
}

export function validateEmail(value: string, t: (key: string) => string): string {
  const trimmed = value.trim()
  if (!EMAIL_RE.test(trimmed))
    return t('error.email')
  return ''
}

export function validatePassword(value: string, t: (key: string) => string): string {
  if (!value)
    return t('message.input_new_password')
  if (value.length < 6)
    return t('error.password')
  return ''
}

export function validateConfirmPassword(password: string, confirmPassword: string, t: (key: string) => string): string {
  if (!confirmPassword)
    return t('message.input_password_again')
  if (confirmPassword.length < 6)
    return t('error.password')
  if (confirmPassword !== password)
    return t('message.password_not_same')
  return ''
}

export function validateUrl(value: string, t: (key: string) => string, required = false): string {
  const trimmed = value.trim()
  if (!trimmed) {
    return required
      ? t('error.url')
      : ''
  }
  if (!isValidHttpUrl(trimmed))
    return t('error.url')
  return ''
}
