export const Badge = ({ unread }: { readonly unread: boolean }) => (
  <p>{unread ? <b>New</b> : <i>Read</i>}</p>
)
