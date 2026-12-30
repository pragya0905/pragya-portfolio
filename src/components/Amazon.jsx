export function Amazon() {
  return (
    <section className="amz" id="amazon" aria-labelledby="h-amz">
      <h2 className="big" id="h-amz">
        <span className="nw">Send in a fake.</span>{" "}
        <span className="nw">Get a real one back.</span>{" "}
        <span className="nw">I built the fix.</span>
      </h2>
      <p className="lead">
        Sellers can ask Amazon for their stock back. If only the product is checked, not whose item it is, a fake can go in and a genuine one can come out.
      </p>
      <h3 className="old">When only the product is checked</h3>
      <div className="tr">
        <div className="t1">
          <h4 id="t-g">Genuine</h4>
          <ol role="list" aria-labelledby="t-g">
            <li><b>Sent in</b>A genuine item</li>
            <li className="no"><b>Requested back</b>Only the product was checked</li>
            <li><b>Sent back</b>Any item of that product</li>
          </ol>
        </div>
        <div className="t2">
          <h4 id="t-s">Fake</h4>
          <ol role="list" aria-labelledby="t-s">
            <li><b>Sent in</b>A fake</li>
            <li className="no"><b>Requested back</b>Only the product was checked</li>
            <li className="hi"><b>Sent back</b>A genuine item they never sent in</li>
          </ol>
        </div>
      </div>
      <div className="case">
        <div className="des" id="built">
          <h3>What I built</h3>
          <p>
            A system that tracks which seller sent in each item, so it can send back that seller’s own stock, not just any match.
          </p>
          <p className="w">Java, Spring Boot, DynamoDB, Lambda, SQS, SNS</p>
          <div className="route" role="group" aria-label="Diagram: how a removal order is handled">
            <p className="st dn">Removal order<span>A seller asks for stock back</span></p>
            <p className="st up dn">Order reason<span>Does it need this seller’s own stock?</span></p>
            <ul role="list" className="fk" style={{ "--n": "2" }} aria-label="Then one of two">
              <li><b>Exact stock</b>Yes: only what this seller sent in</li>
              <li className="ol"><b>Same product</b>No: any matching item will do</li>
            </ul>
            <p className="st up">Sent back<span>Decision logged</span></p>
          </div>
        </div>
        <div className="res">
          <h3>The result</h3>
          <p>
            <strong>95%</strong> of items sent out were the exact stock the order asked for, across 20+ fulfillment centers, with no rise in canceled orders.
          </p>
        </div>
      </div>
      <p className="note">My own simplified diagrams, not Amazon’s.</p>
    </section>
  );
}
