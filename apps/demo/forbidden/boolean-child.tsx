import { Schema } from "effect"
import { Component } from "spar"
export const BadgeView = Component.make({ unread: Schema.Boolean }, function BadgeView({ unread }) {
  return <span>{unread && "New"}</span>
})
