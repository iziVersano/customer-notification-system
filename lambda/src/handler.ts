import type { SQSBatchResponse, SQSHandler } from 'aws-lambda'

// The event as published to the customer-events topic. Raw delivery puts it in the SQS body as it is.
interface CustomerEvent {
  type: string
  orderId: string
  customerId: string
}

function parse(body: string): CustomerEvent {
  const event: unknown = JSON.parse(body)
  if (typeof event !== 'object' || event === null || Array.isArray(event)) {
    throw new Error('event must be a JSON object')
  }
  const { type, orderId, customerId } = event as Record<string, unknown>
  if (!type || !orderId || !customerId) {
    throw new Error('event needs type, orderId and customerId')
  }
  if (typeof type !== 'string' || typeof orderId !== 'string' || typeof customerId !== 'string') {
    throw new Error('type, orderId and customerId must be strings')
  }
  return { type, orderId, customerId }
}

// Only the messages that fail go back to the queue; the rest of the batch is deleted.
export const handler: SQSHandler = async (sqsEvent): Promise<SQSBatchResponse> => {
  const batchItemFailures: SQSBatchResponse['batchItemFailures'] = []

  for (const record of sqsEvent.Records) {
    try {
      const event = parse(record.body)
      console.log(JSON.stringify({ level: 'info', messageId: record.messageId, type: event.type, orderId: event.orderId, customerId: event.customerId }))
    } catch (error) {
      console.error(JSON.stringify({ level: 'error', messageId: record.messageId, error: String(error) }))
      batchItemFailures.push({ itemIdentifier: record.messageId })
    }
  }

  return { batchItemFailures }
}
