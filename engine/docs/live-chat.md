# Live chat — Design → Live chat

A button in a corner of the site that opens a small help panel. The panel shows:

- **your services**, each with a short text and a link;
- **questions and answers**, grouped if you like;
- **"Didn't find your answer? Send us a message"**, which opens a form inside the panel.

Nobody has to be online, and no AI is involved. The panel shows only what you write on this screen, and messages arrive like any other form.

**A site has to be given the live chat first.** An administrator switches it on in **Settings → Features → Live chat**. Until then the *Live chat* entry is left out of the menu and the site shows nothing for it, whatever this screen says. That is how a site that has no use for it keeps it out of the way. The switch travels with a content export, like the widget itself.

Once the site has it, the widget is still off until you switch it on on its own screen. While it is off, pages carry none of its markup or script. It also stays hidden while it has nothing to show (no services, no questions, no form). Administrators and managers can change it, like the popups and the cookie notice.

## The screen

| Section | What it sets |
|---|---|
| **On the site** | The on/off switch. Which pages: every page, only some, or every page except some (`/pricing` is one page; `/blog/*` is the blog and everything under it). Which screens: every screen, wider than a phone, or phones only. |
| **Look** | The corner (bottom right or bottom left) and its distance from the edges. The colours: the site's own, or one of the alternative schemes from Appearance. Optional colours of its own for the accent (the launcher and the panel's top), the text on it, and the panel's background and text. The launcher's icon (speech bubble, question mark or envelope), and whether its words show beside the icon. |
| **Words** | The launcher, title, greeting, section headings, the line above the message button, the button, and the heading over the form. A box left empty uses the engine's own wording; the greyed-out text shows what that is. |
| **Services** | Name, short text, link and link words, in the order shown. *Show the services* hides the section without deleting anything. |
| **Questions and answers** | Question, answer (line breaks are kept), group, and an optional link. Questions with the same group are shown together, and groups appear in the order they first appear in the list. |
| **Send us a message** | Ordinary blocks, normally one form block. *Add a message form* starts one with name, email and message. To reuse a form the site already has, add it as a saved block instead. |

Up to 40 services and 150 questions. In the panel each question is a native disclosure (`<details>`), so the list stays short until a visitor opens one.

**Links that open it.** A link to `#chat` anywhere on the site opens the panel. A link to `#chat-message` opens it straight on the form, so a button like "Ask us" in a page or a menu can lead to it.

## Other languages

The words on this screen are the main language's. Every other language is translated in **Settings → Site translations → Live chat**: the texts, the services, the questions and answers, and the form's labels and options.

The rest is shared across languages: colours, pages, links, and the list itself. A translation is kept against the item it was written for, so reordering the list never moves it onto another item. A question added later shows in the main language until somebody translates it.

The built-in wording used for empty boxes ("How can we help?", "Send us a message", "Close", "Back") is in Site translations too, under the `chat.*` keys.

## The message form

The form is a normal form block, so everything a form block has applies here too:

- its questions, required answers and the conditions that show or hide one;
- bot protection (Security → Bot protection);
- who is emailed and with what;
- the automatic reply to the sender;
- **hidden fields**: a fixed value such as `channel = live-chat`, the page the visitor was on, where they came from, and campaign tags;
- **webhooks**.

Messages arrive in **Enquiries → Form submissions**, under the form's name. The server checks a message against the form as saved in the live chat, in the language of the page it was sent from. It accepts messages only while the widget is switched on and offering the form.

### Sending messages to another system (webhook)

Messages can also be sent on to another system, such as a CRM, a help desk or your own dashboard. Set this up in **Enquiries → Webhooks** (administrators only):

1. **Address.** The receiver's `https://` address.
2. **Events.** *A form block was sent* (`form.submitted`).
3. **Forms.** The live chat form's name, exactly as written in its *Form name*. With none chosen, the webhook receives every form on the site.
4. **Secret** (recommended). Any long random string. The receiver uses it to prove a request came from this site.
5. Optionally **headers**, such as the receiver's own `Authorization` or API key, and a **custom body**. See [tracking-consent-and-forms.md](tracking-consent-and-forms.md#webhooks--enquiries--webhooks).

Each message is then a `POST` with a JSON body:

```http
POST <the address>
Content-Type: application/json
X-Engine-Event: form.submitted
X-Engine-Delivery: 4b0c…            (the same on every retry and resend of this delivery)
X-Engine-Timestamp: 1767225600      (Unix seconds, at the moment of this attempt)
X-Engine-Signature: sha256=9f2c…    (only when a secret is set)
```

```json
{
  "id": "4b0c…",
  "event": "form.submitted",
  "createdAt": "2026-12-01T10:00:00.000Z",
  "site": "https://example.com",
  "data": {
    "submissionId": "…",
    "formId": "<the form block's id>",
    "formName": "Live chat",
    "page": "/services/branding",
    "receivedAt": "2026-12-01T10:00:00.000Z",
    "answers": [
      { "id": "name", "label": "Name", "value": "Ada" },
      { "id": "email", "label": "Email", "value": "ada@example.com" },
      { "id": "message", "label": "Message", "value": "Do you also…" }
    ],
    "hidden": { "channel": "live-chat", "pageUrl": "https://example.com/services/branding" }
  }
}
```

- `answers` are in the form's order. A checkbox question's `value` is a list. A file question gives `file: { name, url }`, where the `url` needs an administrator's sign-in.
- `hidden` holds the form's hidden fields; it is empty when the form has none.
- **Verify** with HMAC-SHA256 of `<X-Engine-Timestamp>.<raw request body>`, keyed with the secret and written as `sha256=<hex>`. Compare in constant time against `X-Engine-Signature`. Refuse a timestamp more than five minutes old.
- **Answer** with any 2xx status within ten seconds. Anything else, or no answer, is retried after ten seconds and again after a minute. Each delivery is shown in the webhook's log, where it can be resent.
- **Store by `X-Engine-Delivery`** (the body's `id`) so that a retry or a resend is not stored twice. `data.submissionId` names the message itself.
- *Send a test* sends `X-Engine-Event: webhook.test` with `{"message": …}` in `data` (or, for a custom body, stand-in values). A receiver should answer 2xx and store nothing.

The webhook is the only way messages leave the site. The widget never reads anything from another system.
