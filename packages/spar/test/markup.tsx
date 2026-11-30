import { Component, Markup, Props } from "spar"

export const ArticleView = Component.make(
  { body: Props.Reactive(Markup.Markup) },
  function ArticleView({ body }) {
    return <article aria-label="Body" markup={body} />
  },
)
