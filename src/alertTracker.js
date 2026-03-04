const { config } = require('./config');

class AlertTracker {
  constructor() {
    this.seen = new Map(); // alertId -> timestamp
  }

  isNew(alertId) {
    const lastSeen = this.seen.get(alertId);
    if (!lastSeen) return true;
    return Date.now() - lastSeen > config.alertCooldownMs;
  }

  mark(alertId) {
    this.seen.set(alertId, Date.now());
    this._cleanup();
  }

  _cleanup() {
    const cutoff = Date.now() - config.alertCooldownMs * 2;
    for (const [id, ts] of this.seen) {
      if (ts < cutoff) this.seen.delete(id);
    }
  }
}

module.exports = new AlertTracker();
