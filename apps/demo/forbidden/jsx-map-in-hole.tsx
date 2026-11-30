export const drawList = ({ items }: { readonly items: ReadonlyArray<string> }) => (
  <ul>
    {items.map((item) => (
      <li>{item}</li>
    ))}
  </ul>
)
