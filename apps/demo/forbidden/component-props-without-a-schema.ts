import { Component } from "spar"
import { CounterView } from "./fixtures/CounterView.tsx"

export const Counter = Component.make({ start: 0 }, CounterView)
