import { createHash, randomUUID } from 'node:crypto'
import { link, lstat, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import { inspectTags, siteKeyPattern, tagStatus } from './tags.mjs'

export const setupGuide = ''
export const sampleEvent = 'demo_sample_ready'
export const exportEvent = 'asset_download_success'
const reserved = new Set(['pageview', 'revenue', 'visitor', 'outbound', 'file_download', 'form_submit', 'engagement'])
const marker = '// Starter-generated a7S adapter '
const excluded = new Set(['node_modules', 'dist', 'build', 'vendor', 'coverage', 'fixtures', 'private'])
const signals = {
  'Google Analytics': /\bgtag\s*\(|googletagmanager\.com/i,
  Plausible: /plausible\.io\/js|\bplausible\s*\(/i,
  PostHog: /\bposthog\b/i,
  Umami: /\bumami\b/i,
  Mixpanel: /\bmixpanel\b/i,
  'Cloudflare Web Analytics': /cloudflareinsights\.com/i,
}
const hooks = /\b(?:track|gtag|capture|generate|checkout|download|signUp)\s*\(|\ba7s-event\b/i

async function stat(path) {
  try { return await lstat(path) }
  catch (error) {
    if (error.code !== 'ENOENT') throw error
    return null
  }
}

export function publicDomain(domain) {
  if (typeof domain !== 'string' || domain.length > 253 ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(domain) ||
      /\.(?:localhost|local|internal|lan|test|invalid|example|onion)$/i.test(domain)) {
    throw new Error('Use the registered DNS hostname of an isolated deployed site, without a scheme, port or path.')
  }
  return domain.toLowerCase()
}

export function eventName(value) {
  if (!/^[a-z][a-z0-9_]{0,63}$/.test(value ?? '') || reserved.has(value)) {
    throw new Error('Choose a stable lower_snake_case custom event name.')
  }
  return value
}

async function localFile(root, relative) {
  if (!relative || relative.split('/').some(part => !/^[a-z0-9_-][a-z0-9_.-]*$/i.test(part))) {
    throw new Error('Use a project-relative path through ordinary directories.')
  }
  let path = root
  for (const part of relative.split('/')) {
    path = join(path, part)
    if ((await stat(path))?.isSymbolicLink()) throw new Error('Project configuration cannot be edited through a symbolic link.')
  }
  return path
}

async function contents(path) {
  const item = await stat(path)
  if (!item) return null
  if (!item.isFile() || item.size > 256 * 1024) throw new Error('Expected a small, ordinary project file.')
  return readFile(path, 'utf8')
}

function jsonObject(value) {
  try { return value === null ? {} : JSON.parse(value) }
  catch { throw new Error('Project JSON could not be parsed. Inspect it locally.') }
}

async function inspect(target) {
  const root = resolve(target)
  if (!(await stat(root))?.isDirectory()) throw new Error('The target must be an existing directory.')
  const manifest = jsonObject(await contents(await localFile(root, 'package.json')))
  const deps = { ...manifest?.dependencies, ...manifest?.devDependencies }
  const framework = deps.next ? 'Next.js' : deps['@tanstack/react-start'] ? 'TanStack Start'
    : deps.astro ? 'Astro' : deps.nuxt ? 'Nuxt' : deps['@sveltejs/kit'] ? 'SvelteKit'
      : deps.vite ? 'Vite' : (await stat(join(root, 'index.html')))?.isFile() ? 'Static HTML' : 'Existing project'
  const starter = ['a7s-builder', 'a7s-starter'].includes(jsonObject(await contents(await localFile(root, 'starter.json')))?.generator)
  const analytics = new Set()
  const mounts = []
  const usages = []
  const review = []
  let inspected = 0
  let scanned = 0
  let truncated = false

  async function scan(directory, depth) {
    if (depth > 8) { truncated = true; return }
    const entries = (await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))
    for (const entry of entries) {
      if (entry.name.startsWith('.') || excluded.has(entry.name)) continue
      if (++inspected > 2000) { truncated = true; return }
      const path = join(directory, entry.name)
      if (entry.isDirectory()) { await scan(path, depth + 1); continue }
      if (!/\.(?:[cm]?[jt]sx?|html|vue|svelte|astro|php|erb|liquid)$/i.test(entry.name) ||
          /(?:^|[.-])(?:spec|test|min|secret|credential|env)(?:[.-]|$)/i.test(entry.name)) continue
      if (entry.isSymbolicLink()) { truncated = true; continue }
      if (!entry.isFile()) continue
      const item = await stat(path)
      if (!item?.isFile() || item.size > 128 * 1024) { truncated = true; continue }
      if (++scanned > 300) { truncated = true; return }
      const body = (await contents(path)) ?? ''
      const relative = path.slice(root.length + 1)
      for (const [provider, pattern] of Object.entries(signals)) {
        if (pattern.test(body)) analytics.add(provider)
      }
      if (!(starter && relative === 'src/analytics.ts')) {
        const managed = managedConfig(body)
        if (managed) {
          if (managed.config) mounts.push({ file: relative, line: 2, kind: 'managed', key: managed.config.siteKey })
        } else {
          const tags = inspectTags(body, relative)
          mounts.push(...tags.mounts)
          if (tags.usage) usages.push(tags.usage)
        }
      }
      if (review.length < 12 && (hooks.test(body) || /layout\.|index\.html$|__root\./.test(entry.name))) {
        review.push(relative)
      }
    }
  }

  await scan(root, 0)
  if (mounts.length === 0) mounts.push(...usages)
  const a7s = tagStatus(mounts, truncated)
  if (mounts.length > 0) analytics.add('a7s')
  const config = starter ? jsonObject(await contents(await localFile(root, 'site.config.json'))) : null
  if (config?.analytics?.enabled) analytics.add('a7s')
  let collection = analytics.has('a7s') ? 'source_signal_detected' : 'no_source_signal'
  if (starter) {
    collection = !config?.analytics?.enabled ? 'disabled' : 'configuration_requires_review'
    if (config?.analytics?.enabled && config.analytics.domain && siteKeyPattern.test(config.analytics.siteKey ?? '')) {
      collection = 'configured_for_hostname'
    }
  }
  const plan = {
    project: framework,
    starter,
    change: 'preserve project',
    source: 'local_source',
    analytics: [...analytics],
    collection,
    a7s,
    review,
    scan: truncated ? 'partial' : 'bounded',
    next: a7s.next,
    guide: setupGuide,
  }
  return { mounts, truncated, plan }
}

export async function diagnose(target) {
  return (await inspect(target)).plan
}


export function configure(){ throw new Error('Analytics disabled') }
