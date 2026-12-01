---
id: socm-1upt
status: open
deps: []
links: []
created: 2026-11-30T13:47:13Z
type: bug
priority: 2
assignee: Shane Keulen
---
# The tabs test announces before the listener may have subscribed

Tabs.test.ts, 'a tab hears what other tabs announce under a name', failed once in a full check on 30 Nov 2026 (timed out after 2s), and passes 8 of 8 alone. It sleeps 5 ms for the stream to subscribe, then announces once; under load the message can go out before anything listens. Not reproduced.


## Notes

**2026-11-30T14:28:46Z**

The same kind in crash.test.ts, 'a value that cannot be shown and a load that dies behind a placeholder are reported': failed once in a full check on 30 Nov 2026 (one of two reports in), passes 6 of 6 alone. It sleeps 50 ms for the second report.

**2026-11-30T23:38:19Z**

Failed again in CI on 30 Nov 2026, on the outbox PR (check run 3718), same 2s timeout; the PR touches neither Tabs.ts nor its test. Job rerun.

**2026-11-30T23:48:24Z**

Tabs.test.ts now waits for its listeners (proved by delaying them 30 ms: the old test fails, the new passes). The crash.test.ts case above is still open.
