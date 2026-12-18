import { beforeEach, describe, expect, it, vi } from 'vitest'

import { persistStringArray, readKey, storedStringArray, writeKey } from './storage'

describe('string array storage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('removes the key for an empty array', () => {
    window.localStorage.setItem('test.order', JSON.stringify(['a']))

    persistStringArray('test.order', [])

    expect(window.localStorage.getItem('test.order')).toBeNull()
    expect(storedStringArray('test.order')).toEqual([])
  })

  it('persists non-empty arrays', () => {
    persistStringArray('test.order', ['a', 'b'])

    expect(window.localStorage.getItem('test.order')).toBe(JSON.stringify(['a', 'b']))
    expect(storedStringArray('test.order')).toEqual(['a', 'b'])
  })

  it('evicts tier 1 keys on quota error while preserving tombstones', () => {
    window.localStorage.setItem('hermes.transcript-tail.v2:1', 'data')
    window.localStorage.setItem('hermes.desktop.preparedSubmissions.spent.v2:s1', 'id1')

    // The test setup replaces the global with a plain in-memory Storage, so spy on the instance.
    const origSetItem = window.localStorage.setItem
    const setItemSpy = vi.spyOn(window.localStorage, 'setItem')
    let count = 0
    setItemSpy.mockImplementation(function (this: Storage, key: string, val: string) {
      count++
      if (count === 1) {
        throw new DOMException('QuotaExceededError', 'QuotaExceededError')
      }
      return origSetItem.call(this, key, val)
    })

    writeKey('new-key', 'val')
    expect(readKey('new-key')).toBe('val')
    expect(window.localStorage.getItem('hermes.transcript-tail.v2:1')).toBeNull()
    expect(window.localStorage.getItem('hermes.desktop.preparedSubmissions.spent.v2:s1')).toBe('id1')

    setItemSpy.mockRestore()
  })
})
