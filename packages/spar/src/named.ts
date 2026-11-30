import { Predicate } from "effect"

export const named = <A>(name: string, value: A): A => {
  if (!Predicate.isFunction(value)) return value

  return Object.defineProperty(value, "name", { value: name, configurable: true })
}
