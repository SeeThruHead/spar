import { Predicate } from "effect"
import type { Component, Declared, Mountable, View } from "../View.ts"
import * as Diagnostics from "./said.ts"

export const TypeId = "~spar/Component"

export const isComponent = <Props, E, R, ViewProps>(
  mountable: Mountable<Props, E, R, ViewProps>,
): mountable is Component<Props, E, R, ViewProps> => Predicate.hasProperty(mountable, TypeId)

export const isPlainView = <Props, E, R, ViewProps>(
  mountable: Mountable<Props, E, R, ViewProps>,
): mountable is View<Props> & View<ViewProps> & Declared =>
  !isComponent(mountable) && Predicate.hasProperty(mountable, "displayName")

export const atOf = (body: object): string => String(Reflect.get(body, "~spar/at") ?? "")

const given = (body: { readonly name: string }): string =>
  Predicate.hasProperty(body, "displayName") && Predicate.isString(body.displayName)
    ? body.displayName
    : body.name

export const nameOf = (body: { readonly name: string }): string => {
  const name = given(body)
  if (name === "") throw new Error(Diagnostics.text("SPAR_COMPONENT_WITHOUT_A_NAME"))

  return name
}
