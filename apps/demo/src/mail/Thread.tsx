import { Effect, pipe, Schema } from "effect"
import { Component, Events, Outbox, Props, Reactive, UiState, View } from "spar"
import { MailApi, ThreadLoadFailed } from "../server/MailApi.ts"
import { MailStore, Replies, Reply } from "./MailStore.ts"

export const ThreadSkeleton = Component.make(
  { id: Schema.String },
  function ThreadSkeleton({ id }) {
    return (
      <article aria-label={`Thread ${id}`}>
        <p role="status">Loading thread {id}</p>
      </article>
    )
  },
)

export const ThreadError = Component.make(
  { error: ThreadLoadFailed },
  function ThreadError({ error }) {
    return (
      <article aria-label={`Thread ${error.threadId}`}>
        <p role="alert">{error.message}</p>
      </article>
    )
  },
)

const ThreadMenu = Component.make(
  { onArchive: Props.Action, onMarkUnread: Props.Action },
  function ThreadMenu({ onArchive, onMarkUnread }) {
    return (
      <ul role="menu" aria-label="Thread actions">
        <li role="none">
          <button role="menuitem" onClick={onArchive}>
            Archive
          </button>
        </li>
        <li role="none">
          <button role="menuitem" onClick={onMarkUnread}>
            Mark unread
          </button>
        </li>
      </ul>
    )
  },
)

const ReplyRow = Component.make({ reply: Props.Reactive(Reply) }, function ReplyRow({ reply }) {
  return <li>{Reactive.map(reply, (item) => item.text)}</li>
})

const closedOnEscapeOrOutside = Effect.fnUntraced(function* (open: UiState.UiState<boolean>) {
  yield* Events.onDocument("pointerdown", UiState.set(open, false))
  yield* Events.onDocument("keydown", (event) =>
    event.key === "Escape" ? UiState.set(open, false) : [],
  )
})

const menuFor = Effect.fnUntraced(function* (status: UiState.UiState<string>) {
  const menuOpen = yield* UiState.make("menuOpen", Schema.Boolean, false)
  const pick = (label: string) => [UiState.set(status, label), UiState.set(menuOpen, false)]

  yield* closedOnEscapeOrOutside(menuOpen)

  const menu = yield* pipe(
    menuOpen,
    Reactive.when(ThreadMenu, { onArchive: pick("Archived"), onMarkUnread: pick("Unread") }),
  )

  return { menuOpen, menu }
})

const repliesTo = Effect.fnUntraced(function* (id: string) {
  const store = yield* MailStore
  const sending = yield* Replies
  const draft = yield* UiState.make("draft", Schema.String, "")
  const replies = yield* pipe(
    Reactive.map(store.select.replies, (all) => all.filter((reply) => reply.threadId === id)),
    Reactive.mapBy(
      (reply: Reply) => reply.id,
      ReplyRow,
      (reply) => ({ reply }),
    ),
  )

  return {
    draft,
    replies,
    onSend: [
      Effect.flatMap(draft.get, (text) => sending.send({ threadId: id, text })),
      UiState.set(draft, ""),
    ],
  }
})

const Loaded = Component.make(
  { id: Schema.String },
  function* Thread({ id }) {
    const api = yield* MailApi
    const thread = yield* api.loadThread(id)
    const outbox = yield* Outbox.Outbox
    const status = yield* UiState.make("status", Schema.String, "In inbox")

    return {
      subject: thread.subject,
      messages: thread.messages,
      status,
      unsent: outbox.pending,
      ...(yield* menuFor(status)),
      ...(yield* repliesTo(id)),
    }
  },
  (props) => (
    <article aria-label={props.subject}>
      <h3>{props.subject}</h3>
      <p>
        Status: <output aria-label="Thread status">{props.status}</output>
      </p>
      <span onPointerdown={Events.stop([])}>
        <button
          aria-expanded={props.menuOpen}
          onClick={UiState.update(props.menuOpen, (open) => !open)}
        >
          Actions
        </button>
        {props.menu}
      </span>
      <p>{props.messages.join(" ")}</p>
      <ul aria-label="Replies">{props.replies}</ul>
      <input
        aria-label="Reply"
        placeholder="Write a reply"
        value={props.draft}
        onInput={(event) => UiState.set(props.draft, event.currentTarget.value)}
      />
      <button onClick={props.onSend}>Send reply</button>
      <p>
        Waiting to send: <output aria-label="Unsent replies">{props.unsent}</output>
      </p>
    </article>
  ),
)

export const Thread = pipe(
  Loaded,
  View.recover(ThreadLoadFailed, ThreadError),
  View.pending(ThreadSkeleton),
)

export const Mail = Component.make({}, function Mail() {
  return (
    <section aria-label="Mail">
      <h2>Mail threads</h2>
      <Thread id="welcome" />
      <Thread id="missing" />
    </section>
  )
})
