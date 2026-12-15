import type { AdminEnv } from './auth.ts'
export async function readReport(_env: AdminEnv, _days: number, _get = fetch, _now = new Date()): Promise<{status:string; retry?:number}> {
  return {status:'unavailable'}
}
