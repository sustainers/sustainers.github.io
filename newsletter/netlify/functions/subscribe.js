const { DOMAIN, REPLY_TO, getNewsletter, createToken, mailgun, functionsUrl, parseForm, htmlPage } = require('../lib/newsletter');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const checkYourEmail = () =>
    htmlPage(200, 'Check your email', '<p>We sent you a link to confirm your subscription. It works for seven days.</p>');

exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, headers: { Allow: 'POST' }, body: 'Method not allowed' };
    }

    const form = parseForm(event);
    if (form.website) return checkYourEmail();

    const newsletter = getNewsletter(form.newsletter);
    if (!newsletter) return htmlPage(400, 'Unknown newsletter', '<p>Please go back and try again.</p>');

    const email = (form.email || '').trim().toLowerCase();
    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
        return htmlPage(400, 'That email address looks wrong', '<p>Please go back and check it.</p>');
    }

    try {
        const { expires, signature } = createToken(email, newsletter.slug);
        const query = new URLSearchParams({ email, newsletter: newsletter.slug, expires, signature });
        const link = `${functionsUrl()}/.netlify/functions/confirm?${query}`;

        await mailgun(`${DOMAIN}/messages`, {
            from: `SustainOSS organizers <${REPLY_TO}>`,
            to: email,
            'h:Reply-To': REPLY_TO,
            subject: `Confirm your subscription to ${newsletter.name}'s newsletter :D`,
            text: `Hi,\n\nSomeone (hopefully you! and all your maintainer friends!), asked to get ${newsletter.name} by email at sustainoss.org.\n\nTo confirm that this is something you actually want and not something you'd hate, open this link and press the button:\n\n${link}\n\nIf this wasn't you, ignore this email and nothing will happen (hooray!). You can also reply to it with any questions.\n\nThanks,\nRichard and the SustainOSS organizers\nhttps://sustainoss.org\n`,
            'o:tracking': 'no',
        });
    } catch (error) {
        console.error(error);
        return htmlPage(502, 'Something went wrong', '<p>Your subscription did not go through. Please try again later.</p>');
    }

    return checkYourEmail();
};
