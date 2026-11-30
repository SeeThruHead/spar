import { Effect, Option } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Component, Props, Reactive, Router } from "spar"
import type { Query, View } from "spar"
import type { Found, ServerUnreachable } from "./api.ts"
import {
  AuthorQuery,
  Member,
  MemberQuery,
  Org,
  OrgQuery,
  Report,
  ReportQuery,
  ReportsQuery,
  Team,
  TeamQuery,
  memberRoute,
  reportRoute,
  reportsRoute,
  teamRoute,
} from "./Deep.ts"
import { DeepMissingView, SegmentView } from "./DeepView.tsx"

type Answer = AsyncResult.AsyncResult<Found, ServerUnreachable>

const foundIn = (result: Answer): Found | null => Option.getOrNull(AsyncResult.value(result))

const labelOf = (result: Answer): string => foundIn(result)?.label ?? ""

const statusOf = (result: Answer): string =>
  result.waiting
    ? "loading"
    : AsyncResult.match(result, {
        onInitial: () => "waiting",
        onFailure: () => "failed",
        onSuccess: () => "loaded",
      })

type Asked<R> = {
  readonly ask: (
    input: Query.Input<string>,
  ) => Effect.Effect<Query.Handle<Found, ServerUnreachable>, never, R>
}

const segment = <Params, R>(
  kind: string,
  query: Asked<R>,
  params: Reactive.Reactive<Params>,
  pick: (params: Params) => string,
) =>
  Effect.map(query.ask(Reactive.map(params, pick)), (handle) => ({
    kind,
    label: Reactive.map(handle.result, labelOf),
    status: Reactive.map(handle.result, statusOf),
  }))

const inner = <Params, Path extends string, R>(
  route: Router.Route<Params, Path>,
  page: View.Component<{ readonly params: Reactive.Reactive<Params> }, never, R>,
) =>
  Effect.map(
    Router.outlet({ routes: [Router.live(route, page)], otherwise: DeepMissingView }),
    (shown) => ({ inner: shown }),
  )

const ReportPage = Component.make(
  { params: Props.Reactive(Report) },
  function* ReportPage({ params }) {
    const report = yield* ReportQuery.ask(Reactive.map(params, (now) => now.report))
    const author = yield* AuthorQuery.ask(
      Reactive.map(report.result, (result) => Option.fromNullishOr(foundIn(result)?.authorId)),
    )

    return { report, author }
  },
  (props) => (
    <section class="segment" aria-label="Report">
      <h1>
        <output aria-label="Report name">{Reactive.map(props.report.result, labelOf)}</output>
      </h1>
      <p>
        <output aria-label="Report status">{Reactive.map(props.report.result, statusOf)}</output>
      </p>
      <p>
        Written by{" "}
        <output aria-label="Author name">{Reactive.map(props.author.result, labelOf)}</output>{" "}
        <output aria-label="Author status">{Reactive.map(props.author.result, statusOf)}</output>
      </p>
    </section>
  ),
)

const Reports = Component.make(
  { params: Props.Reactive(Member) },
  function* Reports({ params }) {
    return {
      ...(yield* segment("Reports", ReportsQuery, params, (now) => now.member)),
      ...(yield* inner(reportRoute, ReportPage)),
    }
  },
  SegmentView,
)

const MemberSegment = Component.make(
  { params: Props.Reactive(Member) },
  function* MemberSegment({ params }) {
    return {
      ...(yield* segment("Member", MemberQuery, params, (now) => now.member)),
      ...(yield* inner(reportsRoute, Reports)),
    }
  },
  SegmentView,
)

const TeamSegment = Component.make(
  { params: Props.Reactive(Team) },
  function* TeamSegment({ params }) {
    return {
      ...(yield* segment("Team", TeamQuery, params, (now) => now.team)),
      ...(yield* inner(memberRoute, MemberSegment)),
    }
  },
  SegmentView,
)

export const OrgSegment = Component.make(
  { params: Props.Reactive(Org) },
  function* OrgSegment({ params }) {
    return {
      ...(yield* segment("Organisation", OrgQuery, params, (now) => now.org)),
      ...(yield* inner(teamRoute, TeamSegment)),
    }
  },
  SegmentView,
)
