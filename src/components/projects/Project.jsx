// One project, shown from the outside and the inside. src/lib/projects.js moves
// the scanner between the two views as the page scrolls.
export function Project({
  id,
  name,
  heading = name,
  color,
  summary,
  short,
  whyTitle,
  why,
  links,
  fact,
  phoneFacts,
  tech,
  outside,
  inside,
}) {
  const titleId = id.replace("p-", "h-");
  return (
    <article className="pj" id={id} aria-labelledby={titleId} style={{ "--v": color }}>
      <div className="track">
        <div className="stage">
          <div className="say">
            <h3 id={titleId}>{heading}</h3>
            <p className="d">
              <span className="lg">{summary}</span>
              <span className="st1">{short}</span>
            </p>
            <div className="why">
              <h4>{whyTitle}</h4>
              <p>{why}</p>
            </div>
            <div className="sw" role="group" aria-label={`${name} view`}>
              <button type="button" className="on" aria-pressed="true">Outside</button>
              <button type="button" aria-pressed="false">Inside</button>
            </div>
            <div className="go">{links}</div>
            {fact && <p className="f">{fact}</p>}
          </div>
          <div className="view">
            {outside}
            {inside}
            <div className="e" />
          </div>
        </div>
      </div>
      <div className="why m">
        <h4>{whyTitle}</h4>
        <p>{why}</p>
        {phoneFacts}
        <p className="w">{tech}</p>
      </div>
    </article>
  );
}
