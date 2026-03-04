const fetch = require('node-fetch');
const { config } = require('./config');
const logger = require('./logger');

async function fetchAlerts() {
  const { url, headers, retries } = config.orefApi;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers, timeout: 10000 });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }

      let text = await res.text();

      // Strip BOM if present
      if (text.charCodeAt(0) === 0xFEFF) {
        text = text.slice(1);
      }

      text = text.trim();

      if (!text || text === '[]') {
        return null;
      }

      const data = JSON.parse(text);

      // API may return a single object or an array
      if (Array.isArray(data)) {
        return data.length > 0 ? data : null;
      }

      return data.id ? [data] : null;
    } catch (err) {
      if (attempt < retries) {
        const delay = Math.pow(2, attempt) * 1000;
        logger.warn(`Fetch attempt ${attempt + 1} failed: ${err.message}. Retrying in ${delay}ms...`);
        await new Promise(r => setTimeout(r, delay));
      } else {
        logger.error(`Failed to fetch alerts after ${retries + 1} attempts: ${err.message}`);
        return null;
      }
    }
  }
}

module.exports = { fetchAlerts };
