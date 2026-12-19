# Five-minute keyboard check

Use the expanded, idle command bar in standard desktop mode. Start with an empty field and no reply playing. No account is needed. If setup is open, press Escape. Leave the microphone off.

| Keys | Expected focus and result |
| --- | --- |
| Type `sample` | Command field shows the text. The voice button changes to Run command. |
| Ctrl+A, Backspace (Command+A on Mac, then Delete) | Command field is empty. Start voice is available again. |
| Tab | Settings button. |
| Enter | Settings opens. No command runs. |
| Escape | Settings closes. The caret returns to Command. |
| Tab, Tab | Settings, then Start voice. Do not press Space or Enter. No audio or sharing should start. |
| Shift+Tab twice | Focus returns to Command. |

Record your OS, version and the first unexpected focus change. The automated companion in `npm run smoke` uses Chromium keyboard events in an isolated profile. It checks the Settings round trip and focus on Start voice without activating it. It does not test a physical keyboard or screen reader.
