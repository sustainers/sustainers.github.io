const crypto = require('crypto');

const DOMAIN = 'sustainoss.org';
const REPLY_TO = 'hola@sustainoss.org';
const DEFAULT_NEWSLETTER = 'main';
const NEWSLETTERS = {
    main: { name: 'the SustainOSS newsletter', list: `sustain-mailing@${DOMAIN}` },
    podcast: { name: 'the Sustain podcast newsletter', list: `podcast-mailing@${DOMAIN}` },
    'lets-talk-docs': { name: "the Let's Talk Docs podcast newsletter", list: `lets-talk-docs-mailing@${DOMAIN}` },
};
const HOME_URL = 'https://sustainoss.org';
const API_BASE = process.env.MAILGUN_API_BASE || 'https://api.mailgun.net';
const TOKEN_LIFETIME_SECONDS = 7 * 24 * 60 * 60;

function getNewsletter(slug) {
    const key = slug || DEFAULT_NEWSLETTER;
    return Object.hasOwn(NEWSLETTERS, key) ? { slug: key, ...NEWSLETTERS[key] } : null;
}

function sign(email, newsletter, expires) {
    return crypto
        .createHmac('sha256', process.env.CONFIRM_SECRET)
        .update(`${email}\n${newsletter}\n${expires}`)
        .digest('base64url');
}

function createToken(email, newsletter) {
    const expires = Math.floor(Date.now() / 1000) + TOKEN_LIFETIME_SECONDS;
    return { expires, signature: sign(email, newsletter, expires) };
}

function isValidToken({ email, newsletter, expires, signature }) {
    if (!email || !newsletter || !expires || !signature) return false;
    if (Number(expires) < Date.now() / 1000) return false;
    const expected = Buffer.from(sign(email, newsletter, expires));
    const received = Buffer.from(signature);
    return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

async function mailgun(path, fields) {
    const response = await fetch(`${API_BASE}/v3/${path}`, {
        method: 'POST',
        headers: {
            Authorization: `Basic ${Buffer.from(`api:${process.env.MAILGUN_API_KEY}`).toString('base64')}`,
        },
        body: new URLSearchParams(fields),
    });
    if (!response.ok) {
        throw new Error(`Mailgun ${path} returned ${response.status}: ${await response.text()}`);
    }
}

// The confirmation link must point at this functions site, not the main website.
function functionsUrl() {
    const url = process.env.CONTEXT === 'deploy-preview' ? process.env.DEPLOY_PRIME_URL : process.env.URL;
    return url || 'https://sustainoss-newsletter.netlify.app';
}

function parseForm(event) {
    const body = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString() : event.body || '';
    return Object.fromEntries(new URLSearchParams(body));
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function htmlPage(statusCode, title, body) {
    return {
        statusCode,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
        body: `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<body style="font-family: sans-serif; max-width: 32em; margin: 4em auto; padding: 0 1em; line-height: 1.5">
<h1>${escapeHtml(title)}</h1>
${body}
<p><a href="${HOME_URL}">Back to SustainOSS</a></p>
</body>`,
    };
}

module.exports = {
    DOMAIN,
    REPLY_TO,
    getNewsletter,
    createToken,
    isValidToken,
    mailgun,
    functionsUrl,
    parseForm,
    escapeHtml,
    htmlPage,
};
