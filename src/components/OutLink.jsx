// A link that opens in a new tab, and says so to screen readers.
export function OutLink({ children, ...link }) {
  return (
    <a {...link} target="_blank" rel="noreferrer">
      {children}
      <span className="vh"> (opens in a new tab)</span>
    </a>
  );
}
