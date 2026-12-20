# OpenDive desktop companion

The companion opens after setup. Switch to the compact toolbar with the rectangle next to Settings. The arrow folds it into a small microphone bar. Your layout choice stays on this computer.

<img width="400" src="screenshots/companion.png" alt="Desktop companion showing two steps, a Stop button and Change request">

*The screenshots use example tasks in the desktop app. The timings illustrate the interface.*

## Choose how much control to give OpenDive

| Mode | What happens |
| --- | --- |
| Dry run | Preview a proposed action on the current screen without sending desktop input. Your selected model can still see the screen. A preview cannot predict later screens. |
| Background | Pick a window by name, or open a temporary browser when available. Cua limits the task to that target. Support depends on the platform and the control. |
| Drive | Allow Cua to use the foreground mouse and keyboard. Your review preferences still apply. |
| Guide | Ask where to click. The assistant can explain, label and draw on the main display. It cannot type, click, open apps or execute saved workflows. |

End the current task and stop voice before switching modes. Switching out of a temporary browser disconnects it. Guide needs an overlay on a supported foreground desktop. It is unavailable on Wayland. For a first look without sharing your screen, use the offline practice in Connection.

## Try Guide with a chart

[Watch the recorded session](https://elreco.github.io/opendive/demo/funnel/) or [download the sample chart](demo/activation.excalidraw). Open it in Excalidraw, select **Guide**, then ask which step loses the most people. The invitation step falls from 960 to 288. Ask what happens if half of the 672 people return. The answer is 624. Guide can mark the chart temporarily. The diagram stays unchanged.

<img width="450" src="screenshots/guide-live.png" alt="Guide answering a spoken question with GPT-Live 1.2 and showing the completed annotation in History">

You can ask the first question in text with a compatible vision model. The recorded voice conversation uses [GPT-Live 1.2](https://elreco.github.io/opendive/guides/voice/#how-do-i-use-gpt-live-1-2-with-chatgpt) with separate API billing.

## Talk and correct a request

Hold **Hold to talk** in the panel, or focus it and hold Space. On Windows and macOS, you can also turn on **Ctrl + Shift + Space** in Voice & language. If another app owns the shortcut, use the button. Tap the microphone for hands-free listening.

**Releasing the button mutes the microphone. Screen sharing continues until Stop.** Check the sharing indicator by the microphone. Use Stop to end a session.

<img width="650" src="screenshots/settings-voice.png" alt="Voice and language settings with the optional system shortcut disabled">

With ChatGPT and GPT-Live 1.2 enabled, OpenAI receives the main screen and mic through a separately billed Live connection. When Live delegates a request to ChatGPT, OpenDive can include the preceding voice exchange for up to 30 seconds. Speaking again can interrupt a pending request. It cannot undo an action that has already reached the app.

**Remember what I point to** is optional and off by default. It includes a small frame from the shared video near the first transcript fragment in the delegated ChatGPT request. The model also gets a fresh screen. The earlier picture helps identify what you meant if the screen changed as you spoke. It is never used as the current control map. Availability and timing depend on the provider.

## Review and reuse

- Open **History** to check step names, elapsed time and reported usage in this session. A dispatched click alone does not prove that the app saved a change.
- Use **Copy** to copy an answer. **Insert** sends a finished answer as literal text through Drive's guarded typing path. Check which field will receive it.
- **Memory → App notes** stores short preferences locally. If enabled, notes go to the model only for a matching application name selected in Background. Different windows of the same app can match. Keep sensitive data out of notes. Switching providers disables sharing.
