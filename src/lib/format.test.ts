import { describe, expect, it } from 'vitest'
import { todayIsoDate } from './format'

describe('todayIsoDate', () => {
  it('uses the local calendar date, not UTC', () => {
    // Lokale Zeit 00:30 – in jeder Zeitzone östlich von UTC wäre das per
    // toISOString noch der Vortag.
    expect(todayIsoDate(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05')
  })

  it('pads month and day', () => {
    expect(todayIsoDate(new Date(2026, 8, 3, 12))).toBe('2026-09-03')
  })
})
