import { afterEach, beforeEach, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import type { Context, SQSEvent, SQSRecord } from 'aws-lambda'
import { handler } from './handler.ts'

function record(messageId: string, body: string): SQSRecord {
  return { messageId, body } as SQSRecord
}

async function run(records: SQSRecord[]) {
  const result = await handler({ Records: records } as SQSEvent, {} as Context, () => {})
  return result as { batchItemFailures: { itemIdentifier: string }[] }
}

// The handler logs every message; keep the test output clean.
beforeEach(() => {
  mock.method(console, 'log', () => {})
  mock.method(console, 'error', () => {})
})
afterEach(() => mock.restoreAll())

test('a good event is processed and not returned to the queue', async () => {
  const body = JSON.stringify({ type: 'order.shipped', orderId: 'A-2001', customerId: 'C-1001' })
  const result = await run([record('m1', body)])
  assert.deepEqual(result.batchItemFailures, [])
})

test('an event with a missing field is reported as failed', async () => {
  const body = JSON.stringify({ type: 'order.shipped', orderId: 'A-2002' })
  const result = await run([record('m2', body)])
  assert.deepEqual(result.batchItemFailures, [{ itemIdentifier: 'm2' }])
})

test('a body that is not JSON is reported as failed', async () => {
  const result = await run([record('m3', 'not json')])
  assert.deepEqual(result.batchItemFailures, [{ itemIdentifier: 'm3' }])
})

test('a body that is JSON but not an object is reported as failed', async () => {
  const result = await run([record('m4', 'null'), record('m5', '["order.shipped"]')])
  assert.deepEqual(result.batchItemFailures, [{ itemIdentifier: 'm4' }, { itemIdentifier: 'm5' }])
})

test('an event with a field that is not a string is reported as failed', async () => {
  const body = JSON.stringify({ type: 'order.shipped', orderId: 2001, customerId: 'C-1001' })
  const result = await run([record('m6', body)])
  assert.deepEqual(result.batchItemFailures, [{ itemIdentifier: 'm6' }])
})

test('only the failing message of a mixed batch goes back to the queue', async () => {
  const good = JSON.stringify({ type: 'order.shipped', orderId: 'A-2001', customerId: 'C-1001' })
  const bad = JSON.stringify({ type: 'order.shipped', orderId: 'A-2002' })
  const result = await run([record('ok', good), record('broken', bad)])
  assert.deepEqual(result.batchItemFailures, [{ itemIdentifier: 'broken' }])
})
