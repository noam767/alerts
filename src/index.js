const { config, validate } = require('./config');
const logger = require('./logger');
const { fetchAlerts } = require('./alertClient');
const { filterAlerts } = require('./regionFilter');
const alertTracker = require('./alertTracker');
const { verify, sendAlertEmail, sendTestEmail } = require('./emailSender');

let running = true;

async function pollCycle() {
  try {
    const alerts = await fetchAlerts();

    if (!alerts) {
      logger.debug?.('No active alerts');
      return;
    }

    const filtered = filterAlerts(alerts);

    if (filtered.length === 0) {
      logger.info(`Poll: ${alerts.length} alert(s) found, none in monitored regions`);
      return;
    }

    for (const alert of filtered) {
      if (alertTracker.isNew(alert.id)) {
        logger.info(`NEW ALERT: ${alert.title} — ${alert.matchingCities.join(', ')}`);
        try {
          await sendAlertEmail(alert);
          alertTracker.mark(alert.id);
        } catch (err) {
          logger.error(`Failed to send email for alert ${alert.id}: ${err.message}`);
        }
      }
    }
  } catch (err) {
    logger.error(`Poll cycle error: ${err.message}`);
  }
}

async function main() {
  logger.info('=== Pikud Ha\'Oref Alert Bot Starting ===');

  validate();
  logger.info('Config loaded');
  logger.info(`Recipient: ${config.email.to}`);
  logger.info(`Poll interval: ${config.pollIntervalMs}ms`);

  await verify();

  if (config.sendTestEmail) {
    logger.info('Sending test email...');
    await sendTestEmail();
    logger.info('Test email sent successfully');
  }

  logger.info('Starting polling loop...');

  while (running) {
    await pollCycle();
    await new Promise(r => setTimeout(r, config.pollIntervalMs));
  }

  logger.info('Bot stopped');
}

process.on('SIGINT', () => {
  logger.info('Received SIGINT, shutting down...');
  running = false;
});

process.on('SIGTERM', () => {
  logger.info('Received SIGTERM, shutting down...');
  running = false;
});

main().catch(err => {
  logger.error(`Fatal error: ${err.message}`);
  process.exit(1);
});
