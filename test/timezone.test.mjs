import test from 'node:test'
import assert from 'node:assert/strict'
import { api } from './helpers/client-internals.mjs'

test('the same instant maps to the selected timezone date and clock', () => {
  const instant = new Date('2026-12-09T23:30:00Z')
  assert.equal(api.zonedDayKey(instant, 'Asia/Shanghai'), '2026-12-10')
  assert.equal(api.zonedHhmm(instant, 'Asia/Shanghai'), '07:30')
  assert.equal(api.zonedDayKey(instant, 'America/New_York'), '2026-12-09')
  assert.equal(api.zonedHhmm(instant, 'America/New_York'), '18:30')
})

test('a civil wall time in the selected timezone resolves back to the right UTC instant', () => {
  assert.equal(api.zonedTimeToInstant('2026-12-10', 7 * 60, 'Asia/Shanghai').toISOString(), '2026-12-09T23:00:00.000Z')
  assert.equal(api.zonedTimeToInstant('2026-12-09', 18 * 60 + 30, 'America/New_York').toISOString(), '2026-12-09T23:30:00.000Z')
})

test('DST boundaries keep the civil wall clock', () => {
  assert.equal(api.zonedTimeToInstant('2026-03-08', 9 * 60, 'America/New_York').toISOString(), '2026-03-08T13:00:00.000Z')
  assert.equal(api.zonedTimeToInstant('2026-11-01', 9 * 60, 'America/New_York').toISOString(), '2026-11-01T14:00:00.000Z')
  assert.equal(api.zonedHhmm(api.zonedTimeToInstant('2026-03-08', 9 * 60, 'America/New_York'), 'America/New_York'), '09:00')
})

test('civilDateOfInstant carries the selected calendar day for view grouping', () => {
  const instant = new Date('2026-12-09T23:30:00Z')
  const ny = api.civilDateOfInstant(instant, 'America/New_York')
  const sh = api.civilDateOfInstant(instant, 'Asia/Shanghai')
  assert.equal(ny.getFullYear(), 2026)
  assert.equal(ny.getMonth(), 11)
  assert.equal(ny.getDate(), 9)
  assert.equal(sh.getDate(), 10)
})
