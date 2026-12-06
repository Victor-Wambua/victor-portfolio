# Contact form endpoint

A Google Apps Script web app that emails each contact-form message to the site owner.
It runs under the owner's Google account. No third-party service sees the messages and
nothing is stored.

## Deploy (once, by the account owner)

1. Go to <https://script.google.com> and choose **New project**. Name it "Portfolio contact form".
2. Replace the contents of `Code.gs` with the file in this folder and save.
3. Choose **Deploy > New deployment > Web app** and set:
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Authorise when asked (it needs permission to send email as you).
5. Copy the **Web app URL** (it ends in `/exec`).
6. Put that URL in `FORM_ENDPOINT` at the top of `js/script.js`, commit and publish.

Opening the URL in a browser should show `{"ok":true}`.

## Changing the code later

After editing `Code.gs`, use **Deploy > Manage deployments > Edit > New version**.
The URL stays the same. Saving alone does not update the live web app.

## Behaviour

- Rejects missing or invalid fields, and a topic not in the list.
- A hidden field (`website`) catches simple bots; filled in, the request is dropped silently.
- Rejects submissions made less than 4 seconds after the page loaded (bots post instantly).
- Rejects messages with more than one link, and any link in the name field.
- At most 3 messages per email address per hour and 40 per day.
- If the endpoint cannot be reached, the site shows the email address instead and keeps the visitor's text.
