output "customer_events_topic_arn" {
  description = "Topic the app publishes events to"
  value       = aws_sns_topic.customer_events.arn
}

output "notifications_queue_url" {
  description = "Queue the Lambda reads from"
  value       = aws_sqs_queue.notifications.id
}

output "notifications_queue_arn" {
  description = "ARN of the notifications queue"
  value       = aws_sqs_queue.notifications.arn
}

output "notifications_dlq_url" {
  description = "Dead-letter queue for notifications that failed 3 times"
  value       = aws_sqs_queue.notifications_dlq.id
}

output "lambda_function_name" {
  description = "Lambda that reads the notifications queue"
  value       = aws_lambda_function.notification.function_name
}

output "lambda_log_group_name" {
  description = "CloudWatch log group with the Lambda logs"
  value       = aws_cloudwatch_log_group.notification_lambda.name
}

output "dlq_alarm_name" {
  description = "Alarm that fires when the dead-letter queue is not empty"
  value       = aws_cloudwatch_metric_alarm.dlq_not_empty.alarm_name
}

output "alerts_topic_arn" {
  description = "Topic the alarm publishes to"
  value       = aws_sns_topic.alerts.arn
}
