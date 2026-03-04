const nodemailer = require('nodemailer');
const { config } = require('./config');
const logger = require('./logger');

let transporter;

function createTransporter() {
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: false,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass,
    },
  });
  return transporter;
}

async function verify() {
  if (!transporter) createTransporter();
  await transporter.verify();
  logger.info('SMTP connection verified successfully');
}

async function sendAlertEmail(alert) {
  if (!transporter) createTransporter();

  const cities = alert.matchingCities || alert.data || [];
  const regions = alert.regions || [];
  const timestamp = new Date().toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' });

  const subject = `🚨 התרעה: ${alert.title || 'התרעת פיקוד העורף'} — ${cities.slice(0, 3).join(', ')}`;

  const html = `
    <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #dc3545; color: white; padding: 16px; border-radius: 8px 8px 0 0;">
        <h2 style="margin: 0;">🚨 ${alert.title || 'התרעת פיקוד העורף'}</h2>
      </div>
      <div style="border: 1px solid #ddd; padding: 20px; border-radius: 0 0 8px 8px;">
        <p><strong>אזורים:</strong> ${regions.join(', ') || 'לא ידוע'}</p>
        <p><strong>ישובים:</strong></p>
        <ul>${cities.map(c => `<li>${c}</li>`).join('')}</ul>
        ${alert.desc ? `<p style="background: #fff3cd; padding: 12px; border-radius: 4px;"><strong>הנחיות:</strong> ${alert.desc}</p>` : ''}
        <hr style="border: none; border-top: 1px solid #eee;">
        <p style="color: #666; font-size: 12px;">זמן: ${timestamp} | מזהה התרעה: ${alert.id || 'N/A'}</p>
      </div>
    </div>
  `;

  const info = await transporter.sendMail({
    from: config.email.from,
    to: config.email.to,
    subject,
    html,
  });

  logger.info(`Email sent: ${info.messageId} — ${cities.join(', ')}`);
  return info;
}

async function sendTestEmail() {
  const testAlert = {
    id: 'test-' + Date.now(),
    title: 'בדיקת מערכת',
    data: ['תל אביב', 'אשקלון'],
    matchingCities: ['תל אביב', 'אשקלון'],
    regions: ['מרכז', 'דרום'],
    desc: 'זוהי הודעת בדיקה מבוט ההתרעות. המערכת פעילה ותקינה.',
  };
  return sendAlertEmail(testAlert);
}

module.exports = { verify, sendAlertEmail, sendTestEmail };
