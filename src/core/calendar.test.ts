import { assert, test } from 'orca/testing'
import { calendarDate, monthDays, shiftMonth, calendarKey } from './calendar.ts'
import { dayOf } from './deadline.ts'

test('calendar preserves date-only deadlines and buckets instants by local date', () => {
  assert.equal(calendarDate({ due: '2026-03-08' }), '2026-03-08')
  const at = Date.parse('2026-03-08T04:30:00Z')
  assert.equal(calendarDate({ deadlineAt: at }), dayOf(at))
  assert.equal(calendarDate({}), undefined)
})

test('month grid starts Monday, includes leap days and crosses years without local-time arithmetic', () => {
  const days = monthDays('2024-02-29')
  assert.equal(days.length, 42)
  assert.equal(days[0], '2024-01-29')
  assert.equal(days[31], '2024-02-29')
  assert.equal(days[41], '2024-03-10')
  assert.equal(monthDays('2026-01-01')[0], '2025-12-29')
  assert.equal(monthDays('9999-12-01').at(-1), null)
  assert.ok(monthDays('0001-01-01').includes('0001-01-01'))
})

test('month navigation clamps day and supported year, keyboard navigation crosses month boundaries', () => {
  assert.equal(shiftMonth('2024-01-31', 1), '2024-02-29')
  assert.equal(shiftMonth('2026-03-31', -1), '2026-02-28')
  assert.equal(shiftMonth('2026-12-20', 1), '2027-01-20')
  assert.equal(shiftMonth('0001-01-01', -1), '0001-01-01')
  assert.equal(shiftMonth('9999-12-31', 1), '9999-12-31')
  assert.equal(calendarKey('2026-03-01', 'ArrowLeft'), '2026-02-28')
  assert.equal(calendarKey('2026-03-08', 'ArrowDown'), '2026-03-15')
  assert.equal(calendarKey('2026-03-08', 'Home'), '2026-03-02')
  assert.equal(calendarKey('2026-03-08', 'End'), '2026-03-08')
  assert.equal(calendarKey('2026-03-31', 'PageUp'), '2026-02-28')
  assert.equal(calendarKey('0001-01-01', 'ArrowLeft'), '0001-01-01')
  assert.equal(calendarKey('2026-03-08', 'Tab'), undefined)
})
