import { launch } from "@spar/browsers"

type Box = {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

type Ring = { readonly box: Box; readonly label?: string }

type Shot = {
  readonly file: string
  readonly caption: string
  readonly crop: Box
  readonly rings: ReadonlyArray<Ring>
  readonly devtoolsOpen: boolean
}

type Slide = {
  readonly html: string
  readonly seconds: number
  readonly scale: number
  readonly name: string
}

const root = new URL("..", import.meta.url).pathname
const film = `${root}artifacts/film/`
const frame = { width: 1512, height: 900 }
const stage = { width: 1512, height: 730 }
const pad = 36
const largest = 2.4
const smallestDevtoolsText = 11
const readable = 13

const filmed: {
  readonly viewport: { readonly width: number; readonly height: number }
  readonly shots: ReadonlyArray<Shot>
  readonly same: boolean
} = await Bun.file(`${film}shots.json`).json()

const devtoolsFrom = filmed.viewport.width * 0.38

const page = (body: string) => `<!doctype html><html><head><meta charset="utf-8"><style>
* { box-sizing: border-box }
body { margin: 0; width: ${frame.width}px; height: ${frame.height}px; background: #0b0d10;
  font-family: system-ui, sans-serif; color: #f4f5f7; overflow: hidden }
.stage { position: relative; width: ${stage.width}px; height: ${stage.height}px; overflow: hidden }
.stage img { position: absolute }
.ring { position: absolute; border: 6px solid #ffd400; border-radius: 12px;
  box-shadow: 0 0 0 4px rgba(0, 0, 0, 0.55), 0 0 28px rgba(255, 212, 0, 0.75) }
.label { position: absolute; background: #ffd400; color: #111; font-size: 28px; font-weight: 700;
  padding: 4px 14px; border-radius: 8px; white-space: nowrap }
.caption { height: ${frame.height - stage.height}px; background: #16181d; border-top: 3px solid #ffd400;
  display: flex; align-items: center; gap: 28px; padding: 0 44px }
.caption .n { font-size: 24px; color: #9aa3b2; font-variant-numeric: tabular-nums; white-space: nowrap }
.caption p { margin: 0; font-size: 36px; line-height: 1.3 }
.card { height: 100%; display: flex; flex-direction: column; justify-content: center; padding: 0 120px }
.card h1 { font-size: 56px; margin: 0 0 36px; line-height: 1.2 }
.card li { font-size: 34px; line-height: 1.5; margin: 6px 0 }
</style></head><body>${body}</body></html>`

const encoded = async (file: string) =>
  Buffer.from(await Bun.file(`${film}${file}`).arrayBuffer()).toString("base64")

const scaleOf = (crop: Box) =>
  Math.min(stage.width / (crop.width + 2 * pad), stage.height / (crop.height + 2 * pad), largest)

const labelTopOf = (y: number, height: number) => {
  if (y > 60) return y - 54
  if (y + height + 60 < stage.height) return y + height + 10
  return y + 18
}

const ringHtml = (ring: Ring, scale: number, left: number, top: number) => {
  const x = left + ring.box.x * scale - 16
  const y = top + ring.box.y * scale - 12
  const width = ring.box.width * scale + 32
  const height = ring.box.height * scale + 24
  const label =
    ring.label === undefined
      ? ""
      : `<div class="label" style="left:${x + width}px;top:${labelTopOf(y, height)}px;transform:translateX(-100%)">${ring.label}</div>`
  return `<div class="ring" style="left:${x}px;top:${y}px;width:${width}px;height:${height}px"></div>${label}`
}

const slideOf = async (shot: Shot, index: number, total: number): Promise<Slide> => {
  const scale = scaleOf(shot.crop)
  const left = stage.width / 2 - (shot.crop.x + shot.crop.width / 2) * scale
  const top = stage.height / 2 - (shot.crop.y + shot.crop.height / 2) * scale
  const image = `<img src="data:image/png;base64,${await encoded(shot.file)}" style="left:${left}px;top:${top}px;width:${filmed.viewport.width * scale}px">`
  const rings = shot.rings.map((ring) => ringHtml(ring, scale, left, top)).join("")
  const caption = `<div class="caption"><span class="n">${index + 1} / ${total}</span><p>${shot.caption}</p></div>`
  return {
    html: page(`<div class="stage">${image}${rings}</div>${caption}`),
    seconds: 4.5,
    scale,
    name: shot.file.replace(/\.png$/, ""),
  }
}

const card = (name: string, title: string, lines: ReadonlyArray<string>): Slide => ({
  html: page(
    `<div class="card"><h1>${title}</h1><ul>${lines.map((line) => `<li>${line}</li>`).join("")}</ul></div>`,
  ),
  seconds: 6,
  scale: 1,
  name,
})

const opening = card("00-title", "A browser entity, kept in IndexedDB, seen in Spar's devtools", [
  "A server runs Effect Cluster with a Stock entity: 3 teas and 3 mugs.",
  "This tab runs its own Cluster with a Shopper entity. Its state is a Spar store saved in IndexedDB.",
  "Watch one press go from the page to the server and back, then reload, then replay.",
])

const closing = card("99-end", "What this showed", [
  "One press: the command, the message, the server's answer and the result, in order in one log.",
  "The press's trace runs through the server's Stock entity and back.",
  "Reload: the basket came back from IndexedDB.",
  `Replay: the exported log rebuilt the same state (checked: ${filmed.same ? "same" : "different"}).`,
])

const slides = [
  opening,
  ...(await Promise.all(
    filmed.shots.map((shot, index) => slideOf(shot, index, filmed.shots.length)),
  )),
  closing,
]

const isOverview = (shot: Shot) => shot.rings.some((ring) => ring.label?.includes("devtools"))

const showsDevtoolsText = (shot: Shot) => {
  if (!shot.devtoolsOpen) return false
  if (isOverview(shot)) return false
  return shot.crop.x + shot.crop.width > devtoolsFrom
}

const tooSmall = filmed.shots
  .map((shot, index) => ({ shot, scale: slides[index + 1]?.scale ?? 0 }))
  .filter(({ shot }) => showsDevtoolsText(shot))
  .filter(({ scale }) => scale * smallestDevtoolsText < readable)
  .map(({ shot, scale }) => `${shot.file} at ${scale.toFixed(2)}x`)

const browser = await launch()
const renderer = await browser.newPage({ viewport: frame })
await slides.reduce<Promise<void>>(async (done, slide) => {
  await done
  await renderer.setContent(slide.html)
  await renderer.screenshot({ path: `${film}slide-${slide.name}.png` })
}, Promise.resolve())
await browser.close()

const list = [
  ...slides.map((slide) => `file 'slide-${slide.name}.png'\nduration ${slide.seconds}`),
  `file 'slide-${closing.name}.png'`,
].join("\n")
await Bun.write(`${film}slides.txt`, `${list}\n`)

const encoder = Bun.spawn(
  [
    "ffmpeg",
    "-y",
    "-loglevel",
    "error",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    `${film}slides.txt`,
    "-vf",
    "fps=30,format=yuv420p",
    "-c:v",
    "libx264",
    "-crf",
    "20",
    "-movflags",
    "+faststart",
    `${film}film.mp4`,
  ],
  { stdout: "inherit", stderr: "inherit" },
)
const exitCode = await encoder.exited

const seconds = slides.reduce((sum, slide) => sum + slide.seconds, 0)
console.log(JSON.stringify({ slides: slides.length, seconds, ffmpeg: exitCode, tooSmall }))
process.exit(exitCode === 0 && tooSmall.length === 0 ? 0 : 1)
