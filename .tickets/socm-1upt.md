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

