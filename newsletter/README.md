# Newsletter signup functions

Double opt-in signup for the SustainOSS newsletter, backed by a Mailgun mailing list.
The main site is on GitHub Pages, so these functions run on their own Netlify site.

1. `subscribe` takes the home page form post and emails a signed confirmation link.
2. `confirm` shows a button, and on POST adds the address to the Mailgun list.

## Setup

- Create a Netlify site from this repo with base directory `newsletter`.
- Set the site URL to `sustainoss-newsletter.netlify.app`, or update the form action in `_includes/home/newsletter.html` and the fallback in `netlify/lib/newsletter.js`.
- Environment variables: `MAILGUN_API_KEY` and `CONFIRM_SECRET` (a long random string).
- In Mailgun, the sending domain is `sustainoss.org` and the lists are `sustain-mailing@`, `podcast-mailing@` and `lets-talk-docs-mailing@sustainoss.org`.
- Newsletters are defined in `NEWSLETTERS` in `netlify/lib/newsletter.js`. A form picks one with a hidden `newsletter` field (`main` by default). To add another, add an entry and create its list.

## Podcast newsletter form

`podcast.sustainoss.org/newsletter` is hosted on Fireside, outside this repo. Replace the Mailchimp form there with:

```html
<form action="https://sustainoss-newsletter.netlify.app/.netlify/functions/subscribe" method="post">
  <input type="hidden" name="newsletter" value="podcast">
  <label for="email">Newsletter</label>
  <input type="email" name="email" id="email" placeholder="email address" required>
  <div style="position: absolute; left: -5000px;" aria-hidden="true"><input type="text" name="website" tabindex="-1" value="" autocomplete="off"></div>
  <input type="submit" value="Subscribe" class="button">
</form>
```

Also remove the `mcjs` Mailchimp script from the Fireside page head if it can be edited.
- Edit the constants at the top of `netlify/lib/newsletter.js` to change the list, sender or wording.
