# Voice guidance in Excalidraw (1.11.1 archive)

[Watch with English captions and transcript](https://github.com/elreco/opendive/blob/v1.11.1/docs/demo/funnel.mp4) · [French captions](https://github.com/elreco/opendive/blob/v1.11.1/docs/demo/funnel.fr.vtt) · [MP4](https://github.com/elreco/opendive/blob/v1.11.1/docs/demo/funnel.mp4) · [Editable chart](https://github.com/elreco/opendive/blob/v1.11.1/docs/demo/activation.excalidraw)

[![The Guide overlay circles Invited a teammate in Excalidraw](https://github.com/elreco/opendive/blob/v1.11.1/docs/demo/funnel.jpg)](https://github.com/elreco/opendive/blob/v1.11.1/docs/demo/funnel.mp4)

## What ran

The Windows app ran in an isolated profile with **Guide** selected, ChatGPT via Codex and the optional GPT-Live 1.2 connection. Two synthetic questions played through a test microphone in one WebRTC session. Live received video of a local Excalidraw editor. We used the sample Google Sheets numbers to prepare the chart before recording. No spreadsheet account was connected during the session.

OpenDive delegated both requests to its desktop agent. The guide overlay circled the invitation row, then pointed at 288 with the calculation for the follow-up. The voice replies are the audio returned in that session. Guide cannot click or type. The marks disappear without editing the chart.

The video places the captured companion beside the editor. It adds titles, zooms, an audio waveform and music, and shortens waiting times. The README animation is a sped-up excerpt. Neither is a latency benchmark.

## Try the same questions

1. Download the [sample diagram](https://github.com/elreco/opendive/blob/v1.11.1/docs/demo/activation.excalidraw) and open it in Excalidraw. Keep it visible on the main display.
2. Connect [GPT-Live 1.2 with ChatGPT](https://elreco.github.io/opendive/guides/voice/#how-do-i-use-gpt-live-1-2-with-chatgpt) on a supported desktop. The recording used **Remember what I point to**. This optional setting is off by default. Live uses a separately billed OpenAI API key.
3. Close private windows first. Normal Live use shares the full main screen and microphone. The recording harness restricted capture to the sample window. Choose **Guide** and start the microphone manually.
4. Ask where the biggest drop occurs. The chart goes from 1,200 to 960, then 288 and finally 216. The largest loss is 672 people, or 70% of 960.
5. After the answer, ask how many would reach that step if half returned. Half of 672 is 336. Adding that to 288 gives 624. The exact wording and annotation style can vary.
6. Press **Stop** to end sharing. Muting the microphone keeps video on.

For comparison, the [expense report and music demos](../showcase/README.md) use scripted scenes.
