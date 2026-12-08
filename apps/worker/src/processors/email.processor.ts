import { Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import nodemailer from 'nodemailer';

export interface EmailJobData {
  to: string;
  subject: string;
  html: string;
}

export function createEmailWorker(connection: IORedis) {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'localhost',
    port: parseInt(process.env.SMTP_PORT || '1025', 10),
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });

  const worker = new Worker<EmailJobData>(
    'email',
    async (job: Job<EmailJobData>) => {
      const { to, subject, html } = job.data;
      console.log(`[Email] Sending to ${to}: ${subject}`);

      await transporter.sendMail({
        from: '"Boundless Tech" <noreply@boundlesstech.co.za>',
        to,
        subject,
        html,
      });

      console.log(`[Email] Sent to ${to}`);
    },
    { connection, concurrency: 5 },
  );

  worker.on('failed', (job, err) => {
    console.error(`[Email] Job ${job?.id} failed:`, err.message);
  });

  return worker;
}
