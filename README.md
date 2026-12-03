# Customer Notification System

DCI Cloud AWS final project. An online shop publishes one event, for example "order shipped", and AWS delivers it to every place that needs it. If something fails, nothing is lost.

![Architecture](architecture/architecture-diagram.png)

## The problem

NotifyNow's app sends every notification itself. One broken channel can break an order, failed messages are lost, and every new notification type means changing the app.

**The idea:** the app only says "this happened". AWS does the rest. Events carry identifiers such as `orderId` and `customerId`, not customer names or email addresses.

## How it works

1. The app publishes an event to the SNS topic `customer-events`.
2. SNS sends a copy to an email address and to the SQS queue `notifications` (fan-out).
3. A Lambda reads the queue, checks the event and writes a log to CloudWatch.
4. If Lambda fails, SQS retries. After 3 failed tries the message moves to `notifications-dlq`.
5. A CloudWatch alarm on the dead-letter queue emails a person.

| AWS service | Role |
|---|---|
| SNS | Fan-out of events, and the alarm email |
| SQS | Queue with retries, plus a dead-letter queue |
| Lambda | Checks and logs each event (TypeScript, Node 22) |
| CloudWatch | Logs and the dead-letter queue alarm |
| IAM | Least-privilege role for the Lambda |
| Budgets | Email alert at $5 a month |

## What's in the repo

```
customer-notification-system/
├── demo-ui/              web demo: plays the shop app
│   ├── server.py         Python server on localhost:8790
│   └── frontend/         React + TypeScript page
├── lambda/               Lambda that reads the queue (src/handler.ts + tests)
├── terraform/            all AWS resources (SNS, SQS, DLQ, Lambda, alarm, budget)
├── presentation/         slides and demo script
├── architecture/         diagram, options and decisions
├── requirements/         business and technical requirements
├── notifications/        SNS and SQS design
├── reliability/          retries, dead-letter queue, failure scenarios
├── monitoring/           CloudWatch logs and alarm
├── security/             IAM design
├── cost/                 cost analysis
├── tests/                test results
└── .github/workflows/    Terraform, Lambda build and test checks
```

## Demo UI

`demo-ui/` plays the shop app, so the flow can be shown with buttons instead of CLI commands.

```
React page → server.py → aws sns publish → SNS → email + SQS → Lambda → CloudWatch Logs
     ↑                                                                    │
     └──── asks every 4 s ←── server.py searches the logs for the order ←─┘
```

- `frontend/`: React + TypeScript (Vite). One card per order, with a button and status dots.
- `server.py`: a small Python server on `localhost:8790`. It runs the AWS CLI for each button, and refuses to start if the profile points to the wrong account.
- Lambda never calls the page. The page asks the server, and the server reads the Lambda logs, the dead-letter queue and the alarm state.

## Run the demo

The AWS resources come from `terraform/` (`terraform apply`, after building the Lambda in `lambda/`). Once they exist, start the web demo:

```bash
cd demo-ui/frontend
npm install
npm run build
cd ..
python3 server.py
```

Open http://localhost:8790. It uses your AWS CLI profile (`AWS_PROFILE`, `AWS_ACCOUNT_ID`).

- **A-2001, Ship order:** a good event. Both dots turn green and the email arrives.
- **A-2002, Ship order:** a broken event with no customer ID. Lambda fails 3 times, the message lands in the dead-letter queue, and the alarm emails after about 5 minutes.
- **Reset demo:** empties the dead-letter queue so the alarm can fire again.

## Next steps

- Duplicate check with DynamoDB
- Real customer emails, for example with SES
- Automatic deploys from GitHub Actions
