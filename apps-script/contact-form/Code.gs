/**
 * Contact form endpoint for the portfolio site.
 *
 * Receives a message from the site's form and emails it to the owner.
 * Nothing is stored: no spreadsheet, no log of message text.
 *
 * Deploy: see README.md in this folder.
 */

// Where messages are delivered.
var RECIPIENT = 'victorwambua004@gmail.com';

// Limits (Apps Script's own mail quota is the final backstop).
var MAX_PER_EMAIL_PER_HOUR = 3;
var MAX_PER_DAY = 40;
var MIN_FILL_MS = 4000;      // a person needs a few seconds to fill the form
var MAX_LINKS_IN_MESSAGE = 1;
var MAX_LENGTHS = { topic: 80, fullname: 100, email: 200, message: 5000 };

var TOPICS = [
  'Salesforce administration or development',
  'Payments and integrations (Stripe, M-Pesa)',
  'Website or custom software',
  'Google Ads, SEO or digital growth',
  'IT support or digital transformation advice',
  'Training',
  'Something else'
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (err) {
    return reply_(false, 'busy');
  }

  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // Spam trap: real visitors never see or fill this field. Pretend success.
    if (data.website) return reply_(true);

    // Timing: bots post instantly. The page sends how long it had been open.
    var elapsed = Number(data.elapsed);
    if (!isFinite(elapsed) || elapsed < MIN_FILL_MS) return reply_(false, 'fast');

    var topic = clean_(data.topic, MAX_LENGTHS.topic);
    var fullname = clean_(data.fullname, MAX_LENGTHS.fullname);
    var email = clean_(data.email, MAX_LENGTHS.email);
    var message = String(data.message || '').trim().slice(0, MAX_LENGTHS.message);

    var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (TOPICS.indexOf(topic) === -1 || !fullname || !emailOk || message.length < 20) {
      return reply_(false, 'invalid');
    }

    // Links: real enquiries rarely contain any; most spam is made of them.
    if (countLinks_(fullname) > 0 || countLinks_(message) > MAX_LINKS_IN_MESSAGE) {
      return reply_(false, 'links');
    }

    if (overLimit_(email)) return reply_(false, 'limit');

    MailApp.sendEmail({
      to: RECIPIENT,
      replyTo: email,
      name: 'Portfolio enquiry',
      subject: 'Enquiry: ' + topic + ' (from ' + fullname + ')',
      body: message + '\n\n---\nTopic: ' + topic + '\nName: ' + fullname + '\nEmail: ' + email +
            '\nSent from the contact form on the portfolio site. Reply to this email to answer.'
    });

    return reply_(true);
  } catch (err) {
    return reply_(false, 'error');
  } finally {
    lock.releaseLock();
  }
}

// Opening the URL in a browser is a quick way to confirm the deployment is live.
function doGet() {
  return reply_(true);
}

function clean_(value, max) {
  return String(value || '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
}

function countLinks_(text) {
  var matches = String(text).match(/(https?:\/\/|www\.)\S+/gi);
  return matches ? matches.length : 0;
}

// Counts only; no message text is kept. Counters expire on their own.
function overLimit_(email) {
  var cache = CacheService.getScriptCache();
  var day = Utilities.formatDate(new Date(), 'Africa/Nairobi', 'yyyyMMdd');
  var perDayKey = 'day-' + day;
  var perEmailKey = 'em-' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email.toLowerCase()));

  var perDay = Number(cache.get(perDayKey) || 0);
  var perEmail = Number(cache.get(perEmailKey) || 0);
  if (perDay >= MAX_PER_DAY || perEmail >= MAX_PER_EMAIL_PER_HOUR) return true;

  cache.put(perDayKey, String(perDay + 1), 21600);   // cache keeps values for 6 hours at most
  cache.put(perEmailKey, String(perEmail + 1), 3600);
  return false;
}

function reply_(ok, reason) {
  var body = ok ? { ok: true } : { ok: false, reason: reason };
  return ContentService.createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}
