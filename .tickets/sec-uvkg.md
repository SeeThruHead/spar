---
id: sec-uvkg
status: open
deps: []
links: []
created: 2026-11-30T09:24:05Z
type: task
priority: 1
assignee: Shane Keulen
parent: sec-b0mq
tags: [layers]
---
# Name an Effect component after its const in the build

Effect.fn drops the function's name, so its place in the UI tree, its name in the devtools and the services the inspector lists all fall back to Component. The dev plugin's describeServices covers only Component.make.


## Notes

**2026-11-30T09:58:00Z**

Names are done, in the build for both Vite and Bun, minified too. Left: the inspector's list of services for an Effect component (describeServices covers only Component.make).
