require('reflect-metadata');

const { NestFactory } = require('@nestjs/core');
const { Mailer, MailModule, SmtpTransport } = require('@nestjs/mail');

async function sendTestMessage() {
  const app = await NestFactory.createApplicationContext(
    MailModule.forRoot({
      from: 'Mozar Accounting <no-reply@example.test>',
      transport: new SmtpTransport({
        host: '127.0.0.1',
        port: 1025,
        startTls: 'opportunistic',
        timeouts: { connect: '5s' },
      }),
      retry: false,
    }),
    { logger: false, abortOnError: false },
  );

  try {
    const result = await app.get(Mailer).send({
      to: 'client@example.test',
      subject: 'Local SMTP test',
      text: 'This message was sent through @nestjs/mail to the local Mailpit inbox.',
    });

    console.log(`Mailpit accepted message ${result.messageId}.`);
    console.log('Open the inbox at http://localhost:8025');
  } finally {
    await app.close();
  }
}

sendTestMessage().catch((error) => {
  console.error(`Local SMTP test failed: ${error.message}`);
  console.error('Start the inbox with docker compose up -d mailpit.');
  process.exitCode = 1;
});
