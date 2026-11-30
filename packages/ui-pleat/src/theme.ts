import * as Pleat from "@pleat/core"
import { Global, Theme, Token, When } from "@pleat/core"
import { make } from "@spar/pleat"

export const { css, styleTag, layer } = make(Pleat)

export const tokens = Token.make({
  color: {
    surface: Token.color,
    raised: Token.color,
    hover: Token.color,
    text: Token.color,
    bright: Token.color,
    link: Token.color,
    problem: Token.color,
    muted: Token.color,
    line: Token.color,
    accent: Token.color,
    accentHover: Token.color,
    accentSoft: Token.color,
    onAccent: Token.color,
    danger: Token.color,
    focus: Token.color,
  },
  radius: { control: Token.length },
  space: { gap: Token.length },
  shadow: { overlay: Token.value },
})

export const light = Theme.make(tokens, {
  color: {
    surface: "#ffffff",
    raised: "#f6f7f9",
    hover: "#f3f4f7",
    text: "#1d2330",
    bright: "#11151c",
    link: "#3d5afe",
    problem: "#d13438",
    muted: "#5b6474",
    line: "#e6e8ec",
    accent: "#3d5afe",
    accentHover: "#2f4ae0",
    accentSoft: "#eef1ff",
    onAccent: "#ffffff",
    danger: "#ce2c31",
    focus: "#3d5afe",
  },
  radius: { control: "0.5rem" },
  space: { gap: "0.625rem" },
  shadow: {
    overlay:
      "0 1px 3px rgb(0 0 0 / 5%), rgb(0 0 0 / 5%) 0 20px 25px -5px, rgb(0 0 0 / 4%) 0 10px 10px -5px",
  },
})

export const dark = Theme.extend(light, tokens, {
  color: {
    surface: "#242424",
    raised: "#2e2e2e",
    hover: "#3b3b3b",
    text: "#c9c9c9",
    bright: "#ffffff",
    link: "#4dabf7",
    problem: "#ff6b6b",
    muted: "#b8b8b8",
    line: "#424242",
    accent: "#1971c2",
    accentHover: "#1864ab",
    accentSoft: "#1b3a5c",
    onAccent: "#ffffff",
    danger: "#ff6b6b",
    focus: "#4dabf7",
  },
})

Global.theme(light)
Global.theme(dark, { when: When.dark })
Global.theme(light, { selector: ':root[data-theme="light"]' })
Global.theme(dark, { selector: ':root[data-theme="dark"]' })
