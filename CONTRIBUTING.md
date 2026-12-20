# Contributing to OpenDive

If a click lands a few pixels off on your display or OpenDive cuts you off mid-sentence, I’d like to hear about it. A [bug report](https://github.com/elreco/opendive/issues/new?template=bug.yml) with a command I can try is a good place to start.

## Pick a first task

- **New to the repo?** [Good first issues](https://github.com/elreco/opendive/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) include a starting file and a check you can run without a paid account.
- **Interested in agent reliability?** [Help wanted](https://github.com/elreco/opendive/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22) covers native input, context and measurement. [See the roadmap](https://github.com/elreco/opendive/milestone/1).
- **Testing on your own machine?** Include OS, architecture, OpenDive version, steps, expected result and observed result. Use synthetic data. Never post credentials or unredacted logs.

Comment on an issue to coordinate, or [ask for a starting point](https://github.com/elreco/opendive/discussions/51). A reproducible report is welcome even without a code change. For a PR, describe how you tested it and use `Closes #NN` only if the change resolves the issue.

For a website change, run `npm ci` and `npm run site:check` with Node.js 24. For a focused conversation test, use `node --test test/conversation.test.js` after installing dependencies.

## Run a local copy

Fork the repository, clone your fork and run these commands with Node.js 24 and npm.

```sh
npm ci
npm run driver
npm run check
npm run smoke
npm start
```

Run `npm run test:driver` to check the bundled [Cua Driver](docs/cua-driver.md), its tools and cursor settings. Keep standard app launches and keyboard and pointer input on the shared [Cua action path](app/cua-actions.js). Test both built-in and model-requested actions. Document any changes to the restricted [niri and Sway mode](docs/linux.md#niri-and-sway) separately.

Try the [five-minute keyboard check](docs/keyboard-check.md) without a model or microphone access.

The smoke test opens real windows in an isolated profile. It uses a simulated screen and makes no model calls. Run it in a graphical session or use `xvfb-run -a npm run smoke` on a Linux CI host.

On GNOME with Wayland, also run `npm run test:gnome` after changing screen sharing. It opens the real app, asks for GNOME’s permission once and checks that sharing ends on Stop, after the permission check and when you stop while GNOME is still opening. It only draws a label and makes no model calls.

Optional tests contact providers. `npm run test:chatgpt` sends a fixed question and the bundled icon through your signed-in Codex account and uses some of your allowance. The [Gemini Live test](docs/latency.md#run-it-yourself) sends a changing test image, simulates desktop actions and may incur API charges.

`npm run test:browser -- chatgpt` uses Codex quota and a real isolated Cua browser. A local server verifies a single draft, its fields and an unpredictable receipt. On Windows with system Chrome installed, append `--test-attach` to exercise profile connection on a fresh English-language test profile. The test only exposes that process to the agent. This exercises the model adapter and driver independently of the Electron UI.

## Find your way around

| Area | Start here |
| --- | --- |
| Command recognition, tool contract and batch validation | [commands.js](app/commands.js) |
| Window lifecycle, interruption and action execution | [main.js](app/main.js) |
| Cua Driver and desktop input | [cua.js](app/cua.js), [cua-actions.js](app/cua-actions.js) and [the input audit](docs/desktop-input-audit.md) |
| Renderer and trusted bridge | [bar.js](app/bar.js) and [preload.js](app/preload.js) |
| Audio and speech boundaries | [audio.js](app/audio.js) and [speech.js](app/speech.js) |
| Model sessions | [gemini.js](app/gemini.js), [gemini-wire.js](app/gemini-wire.js), [codex.js](app/codex.js), [realtime.js](app/realtime.js), [local-vision.js](app/local-vision.js), [minicpm.js](app/minicpm.js) and [openrouter.js](app/openrouter.js) |
| Setup and provider selection | [setup.js](app/setup.js), [providers.js](app/providers.js) and [permissions.js](app/permissions.js) |
| Icons and banner | Edit the SVG files, then run `npm run assets` |

## Before opening a pull request

Read the [community guidelines](CODE_OF_CONDUCT.md). Create a topic branch and open a pull request against `main`. Keep it up to date with `main`, resolve review threads and wait for the Windows, macOS and Linux checks before merging. For security reports use the [private reporting channel](SECURITY.md).

- Describe what changed, which OS you tried it on and what you couldn’t test. Call out new dependencies, permissions and network destinations.
- Keep built-in commands independent of the model. If you measured a speedup, include the machine, sample count, timing boundaries and whether the app or model connection was already running.
- Validate the whole batch before acting on the desktop. Check for cancellation after asynchronous work. Never pass a model-generated command to a shell.
- Keep credentials in the main process. Use synthetic images, simulated connections and harmless sample text in tests.
- Run `npx prettier --write app scripts test package.json` and `npm run check`. For packaging changes, also run `npm run pack` and inspect the unpacked app.

## Update the screenshots and artwork

Run `npm run screenshots` in a graphical session to capture the README gallery. It uses sample data and captures only OpenDive’s own windows. Run `npm run demo-previews` to rebuild both README play buttons from the clean video posters. Set the durations in [the preview script](scripts/demo-previews.js) when replacing a demo. See the [showcase sources](demo/showcase/) to rebuild the videos and animated README preview. Edit the SVG sources and run `npm run assets` to regenerate the artwork, including the [social card](docs/social.png). On your fork, upload the card under **Settings → General → Social preview**.

## Update the engineering post

Edit the [article](docs/inside-opendive/README.md) and run `npm run post` to rebuild its GitHub Pages copy and charts. The interactive figure reads the [recorded points](docs/benchmarks/README.md) at build time. Check the medians and targets offline with `npm run results`. For a new benchmark, save the original responses and record any scoring corrections separately.

## Package a build

Run `npm run dist -- --publish never` on the OS and architecture you’re targeting. For Linux x64, you can use `npm run dist:linux`. Building on the target OS lets npm install the correct optional Koffi binary.

Each build compares the packaged app and assets with the files in the build directory, including the unpacked GNOME helper and Linux resources. It also checks for unexpected top-level files, common credential filenames and missing native binaries. Build from a clean checkout. A byte match can catch a packaging mistake, but the source and dependencies still need review.

For release checks, use `npm run verify:mac -- path/to/OpenDive.zip` on a Mac. The [Windows workflow](.github/workflows/verify-downloads.yml) checks the signer, installs Setup, compares the files with the portable ZIP and uninstalls on a clean runner. Before distributing signed Windows builds, set the exact certificate publisher in both the workflow and the updater configuration in [package.json](package.json). The current value `elreco` identifies the repository owner.

To publish updates, attach the final packages and the matching platform metadata (`latest-mac.yml`, `latest-linux.yml` or `latest.yml`) to the same stable `vX.Y.Z` release. Check filenames, sizes and SHA-512 digests against the final files after signing, notarization and stapling. Update the download links in the main and translated READMEs together.

Keep signing credentials out of the repository. For a fork, change the app ID, branding, publisher and update destinations in [package.json](package.json) and [app/updates.js](app/updates.js) before distributing builds.

Contributions are accepted under the [MIT license](LICENSE).

### Release notes

[GitHub Releases](https://github.com/elreco/opendive/releases) is the OpenDive changelog. Give PRs descriptive titles and labels. GitHub groups changes since the last stable tag using [.github/release.yml](.github/release.yml). Add an optional `.github/releases/vX.Y.Z.md` before merging to explain changes in permissions, new features or upgrade steps.

### Desktop downloads

On `elreco/opendive`, [CI](.github/workflows/ci.yml) publishes automatically after a push to `main` passes the Windows, macOS and Linux checks. It compares the distributed app, dependencies and packaging with the last stable tag. A site, docs or test change alone does not cut another release. If a push supersedes one waiting for CI, the next run includes all unpublished app changes.

- The next patch is automatic. To request a higher version, commit the result of `npm version X.Y.Z --no-git-tag-version --ignore-scripts`. The checked-in version is a floor. Tags point at the tested commit on main. To reproduce a build from a tag, run that command with the tag's version and `--allow-same-version` before `npm ci`.
- The [desktop workflow](.github/workflows/desktop-downloads.yml) builds and tests x64 and ARM64 on each platform. Its manual dispatch stages packages only. Windows builds are unsigned. The macOS apps use ad hoc signatures without Apple notarization. Only Linux receives automatic update manifests.
- Only the publication job can write releases. It validates both AppImage manifests, prepares SHA256SUMS and checks all 15 draft assets against the local sizes and SHA-256 digests before publishing. The final job downloads the public files and checks them again. Microsoft Store submissions are separate.
- To retry a transient failure, rerun failed jobs in the same CI run. A partial draft is resumed only for that run and commit, with matching files. Investigate any conflicting tag, draft or digest before retrying. Never replace published downloads.
- The [download page](docs/download/index.html) checks the public GitHub API for a newer complete stable release. Its static links still work without JavaScript or API access. To refresh the static copy, run `gh run download RUN_ID -R elreco/opendive -D FOLDER` in an empty destination. With the release version set, run `node scripts/prepare-downloads.js FOLDER`, `npm run site` and `npm run site:check`. Commit only the updated site files after publication.
