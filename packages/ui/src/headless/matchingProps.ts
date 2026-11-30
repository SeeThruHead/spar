import type { Matching } from "./suggesting.ts"

export const matchingOf = ({ filter, locale, empty }: Matching): Matching => ({
  ...(filter === undefined ? {} : { filter }),
  ...(locale === undefined ? {} : { locale }),
  ...(empty === undefined ? {} : { empty }),
})
