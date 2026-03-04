// Cities and areas monitored for alerts — Hebrew names as returned by Pikud Ha'Oref API

const SOUTH_CITIES = [
  'אשקלון', 'אשדוד', 'באר שבע', 'שדרות', 'נתיבות', 'אופקים',
  'קריית גת', 'ערד', 'דימונה', 'ירוחם', 'מצפה רמון',
  'קריית מלאכי', 'גן יבנה', 'נחל שורק', 'יד מרדכי',
  'ניצנים', 'זיקים', 'כרמיה', 'נחל עוז', 'כיסופים',
  'עין הבשור', 'אשכול', 'שער הנגב', 'חוף אשקלון',
  'לכיש', 'בני שמעון', 'מרחבים', 'אשקלון - צפון',
  'אשקלון - דרום', 'שדרות - ספר', 'באר שבע - מזרח',
  'באר שבע - מערב', 'באר שבע - צפון', 'באר שבע - דרום',
  'עוטף עזה', 'יבול', 'ניר עוז', 'סעד', 'עלומים',
  'רעים', 'נבטים', 'תקומה', 'ברור חיל', 'סדום',
  'ערערה בנגב', 'כסיפה', 'לקיה', 'חורה', 'תל שבע',
  'ערארה בנגב', 'שגב שלום', 'רהט',
];

const CENTER_CITIES = [
  'תל אביב', 'רמת גן', 'גבעתיים', 'בני ברק', 'חולון',
  'בת ים', 'ראשון לציון', 'פתח תקווה', 'רחובות', 'יבנה',
  'בן זכאי', 'בניה', 'ראש העין', 'כפר סבא', 'רעננה',
  'הרצליה', 'נתניה', 'לוד', 'רמלה', 'מודיעין',
  'נס ציונה', 'גדרה', 'באר יעקב', 'קריית אונו',
  'אור יהודה', 'יהוד', 'גני תקווה', 'כפר קאסם',
  'אלעד', 'שוהם', 'הוד השרון', 'רמת השרון',
  'גבעת שמואל', 'פתח תקווה - מזרח', 'פתח תקווה - מערב',
  'תל אביב - מרכז', 'תל אביב - דרום', 'תל אביב - צפון',
  'ראשון לציון - מזרח', 'ראשון לציון - מערב',
  'חולון - מזרח', 'חולון - מערב', 'הרצליה - מזרח',
  'הרצליה - מערב', 'רמת גן - מזרח', 'רמת גן - מערב',
  'ירושלים', 'בית שמש', 'מבשרת ציון',
];

const ALL_MONITORED = new Set([...SOUTH_CITIES, ...CENTER_CITIES]);

function normalize(name) {
  return name.replace(/[()""'']/g, '').trim();
}

function getRegion(cityName) {
  const normalized = normalize(cityName);
  if (SOUTH_CITIES.some(c => normalized.includes(c) || c.includes(normalized))) return 'דרום';
  if (CENTER_CITIES.some(c => normalized.includes(c) || c.includes(normalized))) return 'מרכז';
  return null;
}

function filterAlerts(alerts) {
  if (!alerts || !Array.isArray(alerts)) return [];

  return alerts
    .map(alert => {
      const matchingCities = (alert.data || []).filter(city => {
        const normalized = normalize(city);
        return ALL_MONITORED.has(normalized) ||
          [...ALL_MONITORED].some(m => normalized.includes(m) || m.includes(normalized));
      });

      if (matchingCities.length === 0) return null;

      const regions = [...new Set(matchingCities.map(c => getRegion(c)).filter(Boolean))];

      return { ...alert, matchingCities, regions };
    })
    .filter(Boolean);
}

module.exports = { filterAlerts, getRegion, SOUTH_CITIES, CENTER_CITIES };
