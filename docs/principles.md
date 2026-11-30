# Principles

What Spar is built on. Each one says what it is and what it rules out.

## It is Effect all the way down

A component is an Effect that builds what its view needs, then a pure view. Whatever it needs is a
service in its type, and whatever can go wrong is a typed error in its type. The app cannot start
until its services are provided and its errors are handled. Work that takes time is an Effect too,
so it can be cancelled, retried and traced, and it stops when the part of the page that started it
goes away.

TypeScript gives every JSX expression one type, so what a child written as a tag needs cannot be
part of its parent's type. The build follows children across files and checks it instead, and a
child that can still fail cannot be written as a tag.

Rules out: a missing provider found in production, an error nobody handled, and work left running
after the user has moved on.

## The view runs once

A component draws its page once. A value that can change is bound to the one piece of text or the
one attribute that shows it, and when it changes only that piece is written. Nothing renders again.

Rules out: stale closures, dependency arrays, memoization, and every bug that comes from a component
function running a second time.

## State lives in one place and changes by name

The app's state lives in stores. A store changes only through commands it names, each with a
Schema for what it carries, and every command goes into one log in the order it happened. State
that only the screen cares about, such as whether a menu is open, sits beside the component that
owns it, and is in the same log.

Rules out: state changed from somewhere nobody can find, and two copies of the truth drifting
apart.

## Data is declared where it is used

A component says which data it needs. It never fetches. Everything asked for at the same time
starts at the same time, one request runs for each input however many components want it, and a
late answer never lands over a newer one.

Rules out: request waterfalls, the same request made by every row of a list, and loading flags kept
by hand.

## Nothing the user did is lost

What must reach the server is saved on the device first, then sent until the server confirms it,
with a key that makes a resend harmless.

Rules out: work that vanished because a request failed, a tab closed or the network dropped.

## Everything that happens can be seen

Every command, change, route and request is one entry in one log, and each belongs to a trace that
starts at the click and runs through the store, the request and the server. The devtools, and an
agent, can read it, step back through it and branch from any moment.

Rules out: guessing what happened.

## Mistakes stop before they run

Where the types can refuse a mistake, it does not compile. Where the build can see it, the build
stops. What can only be seen while the app runs is reported then. Every report has a code, a place
and a fix.

Rules out: errors that nobody, person or agent, can act on.

## One way to do each thing

There is one way to hold app state, one way to hold what only the screen cares about, and one way to
load data, so code written by different people, or by agents, looks the same.

Rules out: a codebase that mixes three styles of the same thing.
