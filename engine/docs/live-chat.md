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

| **How it works** (3.41) | *A help panel* (everything at once, as above) or *a guided conversation* — see below. |
| **Topics** (guided only) | What the conversation offers first, such as "Studio services". Each service and each question then gets a topic or service to belong to. |

Up to 12 topics, 40 services and 150 questions. In the panel each question is a native disclosure (`<details>`), so the list stays short until a visitor opens one.

**Links that open it.** A link to `#chat` anywhere on the site opens the panel. A link to `#chat-message` opens it straight on the form, so a button like "Ask us" in a page or a menu can lead to it.

## The guided conversation (3.41)

Instead of showing everything at once, the panel can walk the visitor through a short conversation:

1. **The greeting** (the *Greeting* box), then **"What’s your name?"** and **"What’s your email?"** — typed at the foot of the panel. A badly typed email is caught before moving on.
2. **"What would you like to know about?"** — a button for each topic that has something in it, a button for any service that has no topic, and **Another question**.
3. **A topic** lists its services as buttons, with **Something else**, **Not sure? Ask a question** and **Back**.
4. **A service** shows its text, a link to its page, and the questions given to that service, with **Request a quote** and **Back**.
5. **Request a quote**, **Something else** and **Ask your own question** each ask the visitor to write a message, which is sent through the message form below.
6. A thank-you line, with **Back to the topics** and **Start over**.

Where the questions show: in each question's *Shown with* box, choose a service (it shows on that service's card), a topic (*Not sure?* in that topic shows it; a topic with none of its own shows its services' questions), or *General* (*Another question* shows it). When no question is tied to anything, *Another question* shows them all.

**What is sent, and when.** Nothing leaves the visitor's browser until they send their message. The name, email and the choices so far are kept for the browser tab (`sessionStorage`), so following a service's link to its page and opening the chat there carries on where it was. Closing the tab forgets them.

**The message form.** The conversation fills the form's name (the question with id `name`, or else its first short-text question), its email (the first email question) and its message (the first long-text question), and shows a consent tick box if the form has one. Bot protection, emails, the reply to the sender, hidden fields and webhooks work as they do for any form. If the form *requires* something else (a company, a choice, a file), the conversation ends on the form itself instead of a message box, so nothing required is skipped. Without a message form at all, the conversation still guides, but asks for no name and offers no way to write.

**The route on the submission.** A message from the conversation carries three more values beside the form's hidden fields, shown with them in Form submissions, in the email and in the webhook's `data.hidden`:

| Name | Value |
|---|---|
| `chatIntent` | `quote` (Request a quote), `question` (Not sure / Another question / Ask your own question) or `other` (Something else) |
| `chatTopic` | the topic's name in the site's main language, when there was one |
| `chatService` | the service's name in the site's main language, when there was one |

They are added only to the live chat's own form, only for topics and services the widget has, and never over a hidden field the form defines with the same name.

All of the conversation's lines can be changed under **Words → The guided conversation** (`{name}`, `{email}` and `{topic}` are filled in) and translated in Site translations, with the topics.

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
    "hidden": { "channel": "live-chat", "pageUrl": "https://example.com/services/branding", "chatIntent": "quote", "chatTopic": "Studio services", "chatService": "Branding" }
  }
}
```

- `answers` are in the form's order. A checkbox question's `value` is a list. A file question gives `file: { name, url }`, where the `url` needs an administrator's sign-in.
- `hidden` holds the form's hidden fields; it is empty when the form has none. A message from the guided conversation adds `chatIntent`, `chatTopic` and `chatService` (above).
- **Verify** with HMAC-SHA256 of `<X-Engine-Timestamp>.<raw request body>`, keyed with the secret and written as `sha256=<hex>`. Compare in constant time against `X-Engine-Signature`. Refuse a timestamp more than five minutes old.
- **Answer** with any 2xx status within ten seconds. Anything else, or no answer, is retried after ten seconds and again after a minute. Each delivery is shown in the webhook's log, where it can be resent.
- **Store by `X-Engine-Delivery`** (the body's `id`) so that a retry or a resend is not stored twice. `data.submissionId` names the message itself.
- *Send a test* sends `X-Engine-Event: webhook.test` with `{"message": …}` in `data` (or, for a custom body, stand-in values). A receiver should answer 2xx and store nothing.

The webhook is the only way messages leave the site. The widget never reads anything from another system.
