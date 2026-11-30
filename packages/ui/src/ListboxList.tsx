import { Effect, pipe } from "effect"
import { Props, View } from "spar"
import * as Headless from "./headless/Listbox.ts"

export const ListboxList = pipe(
  Effect.fn("ListboxList")(
    function* ({ listbox }: { readonly listbox: Headless.Listbox }) {
      return yield* Headless.popup(listbox)
    },
    Effect.map(
      View.of(({ part, groups }) => (
        <ul use={part} class="spar-menu spar-listbox">
          {groups.map((group) => (
            <li key={group.label} role="none">
              {group.label === "" ? null : (
                <span class="spar-menu-label" aria-hidden="true">
                  {group.label}
                </span>
              )}
              <ul use={group.part} class="spar-menu-group">
                {group.options.map((option) => (
                  <li key={option.value} use={option.part}>
                    {option.label}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )),
    ),
    Props.of({ listbox: Headless.Listbox }),
  ),
  View.portal,
)
