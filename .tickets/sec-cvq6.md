---
id: sec-cvq6
status: open
deps: [sec-3utw]
links: []
created: 2026-11-30T09:24:05Z
type: task
priority: 1
assignee: Shane Keulen
parent: sec-b0mq
tags: [layers]
---
# Layer 1 as its own package, with nothing of layer 2 in it

Cut the crossings: render and listen reach Timeline through notice, App reaches the store Inspector, the UI tree and the router, Reactive.mapBy reaches RowKey. Expose a component's place publicly for layer 2.


## Notes

**2026-11-30T10:42:30Z**

Layer 2 is on the render core's public surface (spar/render, spar/render/build), kept by layers.test.ts.
