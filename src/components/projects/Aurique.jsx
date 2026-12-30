import shop from "../../assets/shop.webp";
import shopPhone from "../../assets/shop-p.webp";
import { OutLink } from "../OutLink";

import { Project } from "./Project";

export function Aurique() {
  return (
    <Project
      id="p-aurique"
      name="Aurique Life"
      color="#cabba6"
      heading={
        <>
          Aurique Life<span className="vh">: the online shop</span>
        </>
      }
      summary="My candle brand, and the online shop I built for it. Paying customers since 2025."
      short="My candle shop. Paying customers since 2025"
      whyTitle="One payment, one order"
      why={
        <>
          If a buyer closes the tab right after paying, the order still goes through. One payment can be reported three ways, but only the first report places the order.
        </>
      }
      links={
        <OutLink className="btn" href="https://auriquelife.com">Visit the shop</OutLink>
      }
      tech="React, TypeScript, GSAP, Python, Flask, DynamoDB, SQS, SNS"
      outside={
        <div className="o sc" role="group" aria-label="Aurique Life, outside: what you see">
          <figure>
            <picture>
              <source media="(max-width:599px)" srcSet={shopPhone} width={1000} height={1470} />
              <img
                src={shop}
                alt="The Aurique Life shop, with candles named Deep Calm, The Descent and Padaseva and their prices in rupees"
                loading="lazy"
                width={2200}
                height={1160}
              />
            </picture>
            <figcaption>The live shop, as customers see it.</figcaption>
          </figure>
        </div>
      }
      inside={
        <div className="i sh" role="group" aria-label="Aurique Life, inside: how it works">
          <div className="xr pay">
            <h4 className="cap">What happens to one order</h4>
            <p className="st dn">Customer pays</p>
            <ul
              role="list"
              className="fk"
              style={{ "--n": "3" }}
              aria-label="Three ways the payment can be reported"
            >
              <li><b>Browser</b>reports it, unless the tab closes</li>
              <li><b>Razorpay</b>tells my server directly (webhook)</li>
              <li><b>Timed check</b>looks every 5 minutes</li>
            </ul>
            <p className="st up">
              Order placed, once<span>One conditional write in DynamoDB. Later reports do nothing.</span>
            </p>
            <ol role="list" className="nx">
              <li><b>Ship</b>I book the courier in my admin app.</li>
              <li><b>Track</b>Courier updates come through an SQS queue.</li>
            </ol>
          </div>
        </div>
      }
    />
  );
}
