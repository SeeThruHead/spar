import type { Action } from "spar"
import { Reactive } from "spar"
import { pieces, steps, tokens } from "./oneClick.ts"

type Lit = Reactive.Reactive<ReadonlyArray<number>>

type Props = {
  readonly lit: Lit
  readonly teaTaken: Reactive.Reactive<string>
  readonly teaLeft: Reactive.Reactive<string>
  readonly onSlowTea: Action
}

const litAt = (lit: Lit, numbers: ReadonlyArray<number>) =>
  Reactive.map(lit, (now) => (numbers.some((number) => now.includes(number)) ? "yes" : "no"))

const Badges = (props: { readonly numbers: ReadonlyArray<number> }) => (
  <span data-badges="">
    {props.numbers.map((number) => (
      <span key={String(number)} data-badge="">
        {String(number)}
      </span>
    ))}
  </span>
)

const Box = (props: {
  readonly lit: Lit
  readonly numbers: ReadonlyArray<number>
  readonly name: string
  readonly note: string
}) => (
  <div data-box="" data-lit={litAt(props.lit, props.numbers)}>
    <Badges numbers={props.numbers} />
    <strong>{props.name}</strong>
    <span data-note="">{props.note}</span>
  </div>
)

export const HowItWorks = (props: Props) => (
  <div data-how="">
    <header data-how-head="">
      <h2>How one click works</h2>
      <button onClick={props.onSlowTea}>Reserve one tea, slowly</button>
      <p>
        Tea in basket <output>{props.teaTaken}</output>, left on the server{" "}
        <output>{props.teaLeft}</output>
      </p>
    </header>
    <div data-how-body="">
      <div data-how-left="">
        <div data-diagram="" aria-label="Architecture">
          <div data-side="">
            <h3>Browser tab</h3>
            <Box lit={props.lit} numbers={[1, 7]} name="Spar view" note="buttons and counts" />
            <span data-arrow="">↓ asked</span>
            <Box lit={props.lit} numbers={[6]} name="Basket store" note="saved in IndexedDB" />
            <span data-arrow="">↑ reserved</span>
            <Box lit={props.lit} numbers={[2]} name="Shopper entity" note="on LocalSharding" />
          </div>
          <div data-wire="" data-lit={litAt(props.lit, [3, 5])}>
            <Badges numbers={[3, 5]} />
            <span data-arrow="">⇄</span>
            <strong>WebSocket</strong>
          </div>
          <div data-side="">
            <h3>Server</h3>
            <div data-cluster="">
              <span data-note="">Cluster</span>
              <Box lit={props.lit} numbers={[4]} name="Stock entity" note="holds the count" />
            </div>
          </div>
        </div>
        <ol data-steps="" aria-label="Steps of one click">
          {steps.map((step) => (
            <li key={String(step.number)} data-lit={litAt(props.lit, [step.number])}>
              <span data-badge="">{String(step.number)}</span>
              {step.text}
            </li>
          ))}
        </ol>
      </div>
      <div data-how-code="">
        {pieces.map((piece) => (
          <figure key={piece.file} data-lit={litAt(props.lit, piece.steps)}>
            <figcaption>
              <Badges numbers={piece.steps} />
              {piece.title} <span data-note="">{piece.file}</span>
            </figcaption>
            <pre>
              <code>
                {tokens(piece.code).map((token) => (
                  <span key={token.id} data-tok={token.kind}>
                    {token.text}
                  </span>
                ))}
              </code>
            </pre>
          </figure>
        ))}
      </div>
    </div>
  </div>
)
