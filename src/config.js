require('dotenv').config();

const config = {
  pollIntervalMs: parseInt(process.env.POLL_INTERVAL_MS, 10) || 5000,
  alertCooldownMs: parseInt(process.env.ALERT_COOLDOWN_MS, 10) || 300000,

  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },

  email: {
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: process.env.EMAIL_TO || 'lovableuser917@gmail.com',
  },

  sendTestEmail: process.env.SEND_TEST_EMAIL === 'true' || process.argv.includes('--test'),

  orefApi: {
    url: 'https://www.oref.org.il/WarningMessages/alert/alerts.json',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Referer': 'https://www.oref.org.il/',
      'X-Requested-With': 'XMLHttpRequest',
      'Accept': 'application/json',
    },
    retries: 2,
  },
};

function validate() {
  if (!config.smtp.user || !config.smtp.pass) {
    throw new Error('SMTP_USER and SMTP_PASS must be set in .env file. See .env.example for details.');
  }
}

module.exports = { config, validate };
