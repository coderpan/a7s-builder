import { eventName, sampleEventName, type Asset, type StudioConfig, type StudioMode } from './catalog'

type Tracker = ((...args:
  | [typeof eventName, { mode: 'demo'; asset: Asset }]
  | [typeof sampleEventName, { mode: 'demo'; feature: StudioMode }]
  | ['studio_render_completed', { real_completion_v1: true }]
  | ['waitlist_signup', { source: string }]
) => void) & { q?: unknown[][] }

declare global {
  interface Window { a7s?: Tracker }
}


export function isAnalyticsSkipped() { return true }
export function startAnalytics(_config: NonNullable<StudioConfig['analytics']>) {}
export async function initAnalytics(_options?: {fetcher?: typeof fetch; signal?: AbortSignal}): Promise<NonNullable<StudioConfig['analytics']> | null> { return null }
export function recordDownload(_asset: Asset) {}
export function recordSample(_feature: StudioMode) {}
export function recordRealCompletion(_siteKey: string) { return false }
export function recordWaitlistSignup(_source: string) { return false }
export function resetAnalyticsForTest() {}
