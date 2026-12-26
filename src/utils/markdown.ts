import DOMPurify from 'dompurify'
import { marked } from 'marked'

export type EmojiMaps = Record<string, string>
export type Highlighter
  = | ((code: string, lang: string) => string)
    | ((
      code: string,
      lang: string,
      callback?: (error: unknown | undefined, code?: string) => void,
    ) => void)

const ALLOWED_TAGS = [
  'a',
  'b',
  'blockquote',
  'br',
  'code',
  'del',
  'div',
  'em',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'i',
  'img',
  'li',
  'mark',
  'ol',
  'p',
  'pre',
  's',
  'span',
  'strong',
  'sub',
  'sup',
  'table',
  'tbody',
  'td',
  'th',
  'thead',
  'tr',
  'u',
  'ul',
]

const ALLOWED_ATTR = [
  'alt',
  'class',
  'height',
  'href',
  'loading',
  'rel',
  'src',
  'target',
  'title',
  'width',
]

const SAFE_URL_RE = /^(?:https?:\/\/|mailto:|#)/i
const SAFE_IMG_URL_RE = /^https?:\/\//i

function normalizeSafeHref(href: string | null | undefined): string | undefined {
  const trimmed = (href || '').trim()
  if (!trimmed || !SAFE_URL_RE.test(trimmed))
    return undefined
  return trimmed
}

function sanitizeClientHtml(rawHtml: string): string {
  const fragment = DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOWED_URI_REGEXP: /^(?:https?:\/\/|mailto:|#)/i,
    RETURN_DOM_FRAGMENT: true,
  })
  if (!fragment)
    return ''

  for (const anchor of fragment.querySelectorAll('a')) {
    const safeHref = normalizeSafeHref(anchor.getAttribute('href'))
    if (!safeHref) {
      anchor.removeAttribute('href')
      anchor.removeAttribute('target')
      anchor.removeAttribute('rel')
      continue
    }
    anchor.setAttribute('href', safeHref)
    anchor.setAttribute('target', '_blank')
    anchor.setAttribute('rel', 'noopener noreferrer')
  }

  for (const img of fragment.querySelectorAll('img')) {
    const src = (img.getAttribute('src') || '').trim()
    if (!SAFE_IMG_URL_RE.test(src))
      img.removeAttribute('src')
    else
      img.setAttribute('loading', img.getAttribute('loading') || 'lazy')
  }

  const container = document.createElement('div')
  container.append(fragment)
  return container.innerHTML
}

async function sanitizeServerHtml(rawHtml: string): Promise<string> {
  const { default: sanitizeHtml } = await import('sanitize-html')
  return sanitizeHtml(rawHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      '*': ['class', 'title'],
      'a': [
        'href',
        'target',
        'rel',
        'class',
        'title',
      ],
      'img': [
        'src',
        'alt',
        'title',
        'width',
        'height',
        'class',
        'loading',
      ],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      a: ['http', 'https', 'mailto'],
      img: ['http', 'https'],
    },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const safeHref = normalizeSafeHref(attribs.href)
        if (!safeHref) {
          const { href: _href, target: _target, rel: _rel, ...rest } = attribs
          return { tagName, attribs: rest }
        }
        return {
          tagName,
          attribs: {
            ...attribs,
            href: safeHref,
            target: '_blank',
            rel: 'noopener noreferrer',
          },
        }
      },
      img: (tagName, attribs) => {
        const trimmedSrc = (attribs.src || '').trim()
        if (!SAFE_IMG_URL_RE.test(trimmedSrc)) {
          const { src: _src, ...rest } = attribs
          return {
            tagName,
            attribs: rest,
          }
        }
        return {
          tagName,
          attribs: {
            ...attribs,
            src: trimmedSrc,
            loading: attribs.loading || 'lazy',
          },
        }
      },
    },
  })
}

/**
 * Render and sanitize comment Markdown / Waline HTML across both browser and SSR.
 */
export async function parseMarkdown(content: string): Promise<string> {
  if (!content)
    return ''

  const html = await marked.parse(content, {
    breaks: true,
  })

  if (typeof window !== 'undefined')
    return sanitizeClientHtml(html)

  if (import.meta.env.SSR)
    return await sanitizeServerHtml(html)

  return ''
}
