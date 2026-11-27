import md5 from 'md5'

export const avatarCDN = {
  geekzu: 'https://sdn.geekzu.org/avatar/',
  v2ex: 'https://cdn.v2ex.com/gravatar/',
  loli: 'https://gravatar.loli.net/avatar/',
  cravatar: 'https://cravatar.cn/avatar/',
}

/**
 * Resolve Gravatar-compatible avatar URL by email or hash.
 */
export function getAvatarUrl(email = '', size = 40, host: keyof (typeof avatarCDN) = 'cravatar') {
  const normalized = (email || '').trim()
  const hash = normalized.includes('@')
    ? md5(normalized)
    : normalized
  return `${avatarCDN[host]}${hash}?s=${size}&r=G&d=`
}
