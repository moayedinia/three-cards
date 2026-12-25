# TensorPass on a phone: product review

25 December 2026 · May Moayedinia, with Claude Code

A phone visitor can get a useful answer from a site in seconds, then lose the way to the app at the moment they need it. That step should be fixed first.

## What was tested

The path from a site’s chat to the app’s store page, in simulated iPhone and Android browsers with no AI account connected. Claude ran the tests on 25 December 2026, on tensorpass.app and AI Connect 0.1.27. The app itself was not opened.

## Top three problems

1. **On Android, the app can vanish from the invitation.** After three free answers, the chat invites visitors to use their own AI, without the usual advice to tap Allow when Chrome asks. If they tap Block, the Use TensorPass button disappears with no explanation.
2. **People learn too late that their iPhone cannot run the app.** It needs iOS 27.2. The site’s chat first said 17.2, then 27.2. A simulated iPhone on iOS 26 gets the same buttons as one on 27.2, with no warning before the App Store. A related report, [#711](https://github.com/tensorpass/aiconnect/issues/711), was closed as not planned.
3. **The name changes halfway.** “Open in TensorPass” leads, without the app, to a page titled “Continue in AI Wallet”.

## Fix first: the Android invitation

It stands between a visitor who just got value and the app. The help text already exists, so a three-line change shows it. That change passed 21 related tests on simulated phones and still needs a check on a real Android phone.

Next, state “iOS 27.2 or later” beside the App Store button, and use the name TensorPass on that page.

## Measuring it without usage data

- **Main measure:** connections on tensorpass.app before and after the fix. AI Connect already sends an anonymous signal for each, without the phone type.
- **Store check:** visits and downloads from the web, in both app stores’ dashboards.
- **Watch five people:** go from a first question to an answer on their own account. Aim for four without help.
