import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

const dialog = window.HTMLDialogElement.prototype
dialog.showModal ??= function () { this.open = true }
dialog.close ??= function () { this.open = false }

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

export function mockFetch() {
  const fn = vi.fn()
  vi.stubGlobal('fetch',fn)
  return fn
}
export function response(data,status=200) {
  return { ok:status < 400, status, json:async () => data }
}
