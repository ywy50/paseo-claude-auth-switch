# Paseo Claude Auth Switch

## Quick start

On the machine running your Paseo daemon, install the reviewed registry version:

```bash
paseo plugin add ywy50/claude-auth-switch
```

Create the key file on that same machine, then paste only your Anthropic API key into it:

```bash
mkdir -p ~/.secrets
touch ~/.secrets/paseo-claudeapi
chmod 600 ~/.secrets/paseo-claudeapi
nano ~/.secrets/paseo-claudeapi
```

Enable plugins in Paseo's host settings if they are disabled. Both the daemon and every desktop or mobile client must support Paseo plugins; use Paseo 0.15.1 or later.

Open an existing **Claude** session. Above its message composer, open **Claude: regular login** and choose **Use API key**. Choose **Use regular login** to switch back. For multiple keys, add named files in the plugin settings; the same session menu lists each one. Wait for the current turn to finish before switching. Choose the model through the session's normal model picker.

Open **Claude API spending** in the upper-left sidebar for spending and budget settings.

## Interface previews

The authentication picker stays above the session composer:

![Authentication picker with API key selected](assets/picker.png)

The settings screen manages named key files on the daemon machine:

![Settings with Personal and Work key files](assets/settings.png)

![Spending dashboard for two named keys](assets/spending.png)

These previews render the plugin's real settings component and menu descriptors using demo host data. The surrounding host layout is a preview fixture, not a full Paseo window. They contain no real session content or credentials.

## What it does

Switches credentials for the same saved Claude conversation, without requiring a new session. Each session remembers its own choice. The workspace header also offers a **Claude login / API** menu.

The plugin reloads only the selected Claude agent. It does not restart the Paseo daemon. It never sends a follow-up prompt automatically.

It targets Paseo's built-in `claude` provider, including existing sessions. It does not switch Codex sessions, create a separate provider, or require a separate authentication page.

## Configure API key files

Open the plugin’s **Claude Auth Switch** settings page in Paseo. Each entry has a name and file path. Use **Add key file** to add another, then **Save key files** to save the list. Names must be nonempty and distinct; paths must be absolute or start with `~/`. The initial entry is named **API key** and uses `~/.secrets/paseo-claudeapi`.

For example, name two entries **Personal** and **Work**, pointing to different key files. Open the authentication picker in the session you want to change and choose **Use API key: Personal** or **Use API key: Work**. The picker shows the selected key's name. Every session remembers its own choice, and you can switch directly between keys or back to regular login.

Selections follow stable entry identifiers, so renaming or reordering entries does not switch a session to a different key. Removing an entry does not delete its file and never silently substitutes another key: affected sessions must select an available key or regular login before reopening. To edit a key's name or path, change its existing entry rather than removing and adding it again.

Upgrading from a single-file version automatically preserves its configured path and existing API session choices as the initial entry. There is no automatic key rotation or failover.

The path belongs to the daemon machine, even when you edit it from another computer. Settings store only names and paths, never key contents. New key choices appear in session menus within a few seconds. Changes apply at the next API session launch or authentication switch; already running sessions keep their current credentials until reopened. No daemon restart is needed.

Empty lists, duplicate names, and relative or empty paths are rejected. The file must exist and contain one nonempty line. Changing the path does not copy, create, or move a secret file.

## API spending and monthly budgets

Open **Claude API spending** in the upper-left sidebar to see each named key’s recorded spend across sessions, both for the current cycle and all time. The session’s Claude auth menu shows that conversation’s recorded API spend and opens **Spending and settings…**. The context usage popover can also show spending for the active API key.

Choose **Claude API settings** in the sidebar or **Key files and budgets** on the spending screen to set an optional monthly USD allowance, rollover day, and time zone per key. A day beyond the end of a short month uses its last day. **Start new cycle now** resets the displayed cycle spend while preserving history and the next scheduled rollover. Unused allowance does not carry over.

Remaining allowance is estimated by subtracting locally recorded Claude Code costs from your configured budget. It excludes usage outside this daemon, earlier usage, and turns whose cost could not be measured. It does not query Anthropic’s balance or add credits. Totals follow the named entry, so duplicate entries for the same secret are tracked separately. If several keys share an organization budget, allocate part of that budget to each. The spending ledger lives in `$PASEO_HOME/claude-auth/spending.json` and contains no secrets or prompts.

## Credentials and state

By default, the key lives at `~/.secrets/paseo-claudeapi` on the daemon machine. Remote clients receive controls from that daemon; they do not need a separate plugin installation or a copy of the key.

API mode reads only the selected file at each launch and supplies `ANTHROPIC_API_KEY`, clearing inherited OAuth-token and auth-token environment overrides. Regular mode clears the API-key environment override and uses your existing Claude login. Sessions with no saved selection keep their original environment. A global Claude `apiKeyHelper` or API-key settings can override the intended regular-login behavior; configure those separately.

Only per-session authentication choices are saved in `$PASEO_HOME/claude-auth/modes.json` (normally `~/.paseo/claude-auth/modes.json`). The key is never returned to the client or stored in plugin state. Normal API requests authenticate to Anthropic with the key.

If a reload fails, the previous selection is restored. Reload that agent before continuing. A successful switch means the agent reload completed; API billing and later process startup can still fail independently.

## Releases and sharing

Install the latest Git source directly:

```bash
paseo plugin add git:ywy50/paseo-claude-auth-switch
```

To install a particular release, select its tag:

```bash
paseo plugin add git:ywy50/paseo-claude-auth-switch --ref v1.3.1
```

[GitHub releases](https://github.com/ywy50/paseo-claude-auth-switch/releases) include the version's changelog notes, a source archive, its SHA-256 checksum, and a provenance attestation. The plugin is platform-independent; there are no separate operating-system builds. See [CHANGELOG.md](CHANGELOG.md) for changes and [docs/releasing.md](docs/releasing.md) for the release procedure.

The source has an MIT license and includes no personal credentials or session state. Recipients use their own Claude login and API key. The stable plugin ID is `claude-auth`, preserving existing installations and state.

The Paseo registry reviews a pinned commit. Publishing a GitHub release does not automatically update an approved registry listing.

## Development

Clone and prepare a local directory installation:

```bash
gh repo clone ywy50/paseo-claude-auth-switch
cd paseo-claude-auth-switch
npm ci
paseo plugin add .
```

Install dependencies again after pulling changes:

```bash
npm ci
```

Check types and run tests:

```bash
npm run typecheck
npm test
```

Tests use a fake key and a temporary home. They cover switching both ways, retaining session identity, persistence, busy-turn rejection, failed-reload rollback, controls for existing sessions, single-file migration, independent choices across multiple sessions, renamed and removed entries, custom key paths, key-file content changes, and missing files. They also cover cost accounting, resets, and monthly rollover. They do not make model API calls.

After editing an installed directory plugin, reload that plugin:

```bash
paseo plugin reload claude-auth
```

## Recreate the previews

Install the development dependencies, then download the headless browser:

```bash
npm ci
npx playwright install chromium
```

Render the previews and icon:

```bash
npm run screenshots
```

The preview server binds only to loopback and closes when the capture finishes. The capture exercises key selection, returning to regular login, adding and removing named files, duplicate-name validation, and saving settings using a fake host; it never opens a real Claude session or reads a key file.
