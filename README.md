# Three Cards

Write one line. Get three directions your story could take, written by the AI account you already use.

Built with [AI Connect](https://github.com/tensorpass/aiconnect) 0.1.27. Claude Code (Claude Opus 5.6) wrote the code and ran the tests.

This repository also holds a one-page [product review of TensorPass on a phone](REVIEW.md). The `issue` folder holds the test behind its first problem, and `bash issue/reproduce.sh` runs it on an unchanged AI Connect.

![Three Cards on a phone sized screen, with a simulated wallet](phone.png)

## The problem

A writer with a half formed idea often gets stuck on the first choice: which story is this? A general chat answers with one long reply, which is slow to compare on a phone. Three short cards are quick to compare, and one tap opens the one you like into a first scene.

It is also a small side feature that would be hard to justify paying for per answer. Running it on the visitor's own account removes that cost.

## Decisions

| Decision | Why | What it costs |
| --- | --- | --- |
| Ask for the idea before asking to connect | The visitor sees what they are connecting for | Some visitors type and then leave at the connect step |
| Keep the idea through connect, decline, error and reload | Losing typed text at a permission step feels like a punishment | The idea stays in the tab's session storage |
| Labelled lines instead of JSON | Cards appear while the answer is still being written | A model that ignores the format needs a retry, which the page explains |
| Own screen, SDK's connect window | The connect steps differ by phone and browser, and the SDK already handles them | Less control over that window's look |
| No tools and no server | The cards need only the visitor's idea | It cannot save or share cards |

## Pass or fail

- [x] Without a wallet, the page says how to connect and keeps the idea after a reload
- [x] An idea sent before connecting goes out once the account connects, and only once
- [x] After a decline, nothing is sent, the page says so and the idea is still there
- [x] While the answer is written, the page says so, shows cards as they arrive and offers Stop
- [x] After an error, the page says why and Try again works
- [x] No sideways scrolling at 320 px, and every button on the page is at least 44 px tall
- [ ] Works with a real account, on a real phone

The ticked lines are covered by `npm run e2e`, which plays the wallet. It uses no real AI account.

## Run it

```bash
npm install
npm run dev       # http://localhost:4700
npm test          # the card reader
npm run e2e       # every state, on a phone sized screen
```

A site key is optional and public. It turns on TensorPass's free answers and sign in. Copy `.env.example` to `.env.local` to set it.

## Next

1. Watch five writers use it on their own phones, and note where they stop at the connect step.
2. Let the visitor redraw one card and keep the other two.
3. Load the SDK after the first tap, since the page's main script is about 173 KB compressed.
