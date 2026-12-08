# Changelog

## [Unreleased]

## [1.4.0] - 2026-12-08

- Set a key’s current billing-cycle spend to a known total. Future tracked usage adds to it, and session history is preserved.
- Choose the exact monthly reset day, hour, minute, and time zone for each key. Existing schedules keep their midnight reset.
- Manage key files, spend, and budgets in one card. Save applies settings and spend corrections together, unfinished drafts survive a reload, and removing a key requires confirmation.

## [1.3.8] - 2026-12-08

- Remove the Claude API spending report from the context-window popup. Spending and budgets remain available in the Claude API sidebar page.
## [1.3.7] - 2026-12-08

- Preserve the composer dropdown and suppress its unanchored top-left duplicate on affected desktop clients.
## [1.3.5] - 2026-12-08

- Show session spending in Paseo’s built-in usage popover and keep authentication switching in the composer.
## [1.3.4] - 2026-12-08

- Group each key file, its spending, and its budget controls in a compact card.

## [1.3.3] - 2026-12-08

- Show key files and budgets directly below the spending overview on one page.
## [1.3.2] - 2026-12-08

- Keep spending and key settings together under one Claude API sidebar entry.
## [1.3.1] - 2026-12-08

- Add a direct sidebar shortcut to API key and budget settings and simplify the spending dashboard.

## [1.3.0] - 2026-12-08

- Track local Claude API spend per session and across sessions per named key.
- Set optional monthly USD allowances with a rollover day and time zone, see estimated remaining allowance, and start a new cycle manually.
- Open spending and key settings from the Claude API sidebar shortcut or the session authentication menu.

## [1.2.0] - 2026-12-04

### Added

- Configure multiple named API key files and choose any of them directly from a Claude session.
- Independent key selections for each session, including direct switches between API keys and back to regular login.
- Add, rename, edit, and remove key-file entries with validation for duplicate names and invalid paths.
- Automatic migration of existing single-file settings and API selections.
- Updated interface previews and tests for multiple keys, migration, removed entries, and per-session persistence.

### Changed

- Removed key entries block affected API sessions from reopening until another key or regular login is chosen, rather than substituting credentials.


## [1.1.1] - 2026-11-14

### Added

- Registry card icon and labeled interface previews for the authentication picker and API key file settings.
- Reproducible browser capture with demo host data, including checks for switching both ways and saving the configured path.


## [1.1.0] - 2026-11-13

### Added

- Switch existing Claude conversations between regular login and an API key from the session composer or workspace header.
- Remember the authentication choice separately for each session.
- Configure the API key file in the plugin settings, with `~/.secrets/paseo-claudeapi` as the default and support for absolute paths and `~/`.
- Reject switches during running turns and restore the previous selection if reopening the agent fails.
- Installation instructions, a registry overview, MIT license, and automated checks.
- Tag-driven GitHub releases with changelog notes, a source archive, checksum, and provenance attestation.

[Unreleased]: https://github.com/ywy50/paseo-claude-auth-switch/compare/v1.4.0...HEAD
[1.4.0]: https://github.com/ywy50/paseo-claude-auth-switch/compare/v1.3.8...v1.4.0
[1.1.0]: https://github.com/ywy50/paseo-claude-auth-switch/releases/tag/v1.1.0

[1.1.1]: https://github.com/ywy50/paseo-claude-auth-switch/compare/v1.1.0...v1.1.1

[1.2.0]: https://github.com/ywy50/paseo-claude-auth-switch/compare/v1.1.1...v1.2.0

[1.3.0]: https://github.com/ywy50/paseo-claude-auth-switch/compare/v1.2.0...v1.3.0
