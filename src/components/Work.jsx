import { useEffect, useState } from "react";
import { SOCIAL_LINKS } from "../data/content";
import { Barcode } from "./Barcode";
import { OutLink } from "./OutLink";
import { Skills } from "./Skills";

// How long the shop has been running, counted the same way as the Amazon dates: June 2025 is month one.
function monthsSinceJune2025(now = new Date()) {
  const months = (now.getFullYear() - 2025) * 12 + now.getMonth() - 4;
  const part = (count, word) => (count ? `${count} ${word}${count > 1 ? "s" : ""}` : "");
  return [part(Math.floor(months / 12), "year"), part(months % 12, "month")].filter(Boolean).join(" ");
}

export function Work() {
  // The page is built ahead of time, so the month is worked out again when someone opens it.
  const [shopAge, setShopAge] = useState(monthsSinceJune2025);
  useEffect(() => setShopAge(monthsSinceJune2025()), []);

  return (
    <section className="jobs" id="jobs" aria-labelledby="h-jobs">
      <div className="wk">
        <h2 className="big" id="h-jobs">Where I’ve worked</h2>
        <div className="lab me">
          <img
            src="/me.webp"
            srcSet="/me-360.webp 360w, /me.webp 720w"
            sizes="(max-width:599px) 110px, 360px"
            alt="Pragya Kumari"
            loading="lazy"
            fetchPriority="low"
            width={720}
            height={900}
          />
          <h3 className="nm">Hi, I’m Pragya</h3>
          <div className="fx">
            <dl>
              <div>
                <dt>Looking for</dt>
                <dd>A full-time role in <span className="nw">full-stack</span>, cloud or AI</dd>
              </div>
              <div><dt>Can start</dt><dd>Immediately</dd></div>
              <div><dt>Based in</dt><dd>Hyderabad, India (UTC+5:30). Open to remote work or relocation</dd></div>
            </dl>
            <p className="lk">
              <OutLink href={SOCIAL_LINKS.resumeUrl}>Get my resume</OutLink>
              <a href={`mailto:${SOCIAL_LINKS.email}`}>Email me</a>
            </p>
          </div>
        </div>
        <article className="lab b" aria-labelledby="j-amz">
          <h3 id="j-amz">Amazon</h3>
          <dl className="f">
            <div><dt>Role</dt><dd>Software Development Engineer <span className="nw in">(SDE I)</span></dd></div>
            <div>
              <dt>Dates</dt>
              <dd>
                <span className="nw in">January 2024</span> to <span className="nw in">May 2025</span><span>1 year 5
                months</span>
              </dd>
            </div>
          </dl>
          <p>
            On my team, I built the system that stops sellers swapping fakes for genuine items. <a className="go2" href="#built">See how it works<span className="vh">: the Amazon
            system</span></a>
          </p>
          <dl className="n">
            <div>
              <dt>95%</dt>
              <dd>of items sent out were the exact stock the order asked for, across 20+ fulfillment centers</dd>
            </div>
            <div>
              <dt>45%</dt>
              <dd>
                less time to process a shipment. It now starts as soon as work arrives. <span className="w">Polling on EC2 to Lambda and SQS</span>
              </dd>
            </div>
            <div>
              <dt>Zero</dt>
              <dd>
                downtime while I split one large service into smaller ones. <span className="w">EC2 monolith to microservices</span>
              </dd>
            </div>
          </dl>
          <p>
            I also built a live error dashboard and led code and design reviews on 5 projects.
          </p>
          <p className="w">Java, Spring Boot, Python, React, TypeScript, Lambda, EC2, SQS, SNS, ECS, DynamoDB</p>
          <div className="bar"><Barcode text="Amazon" /></div>
        </article>
        <article className="lab a" aria-labelledby="j-aur">
          <h3 id="j-aur">Aurique Life<span className="vh">: my job as founder</span></h3>
          <dl className="f">
            <div><dt>Role</dt><dd>Founder and software engineer</dd></div>
            <div><dt>Dates</dt><dd>June 2025 to&nbsp;now<span>{shopAge}</span></dd></div>
          </dl>
          <p>
            I left Amazon to start this candle brand and built its online shop. It’s had paying customers since 2025.
          </p>
          <p className="lk">
            <a href="#p-aurique" data-inside="p-aurique">See how an order works</a>
            <OutLink href="https://auriquelife.com">Visit the shop</OutLink>
          </p>
          <p className="w">React, TypeScript, GSAP, Python, Flask, DynamoDB, SQS, SNS</p>
          <div className="bar"><Barcode text="Aurique Life" /></div>
        </article>
        <div className="lab want">
          <h3>Why I want a job now</h3>
          <p>
            I miss solving hard problems at scale with a strong team. The shop is up and running, and I’d look after it outside work hours.
          </p>
        </div>
      </div>
      <div className="early">
        <h3 className="eh">Earlier: internships and degree</h3>
        <ul role="list" className="labs">
          <li className="lab s">
            <h4>DivineAI</h4>
            <dl className="f">
              <div><dt>Role</dt><dd>Data analyst intern</dd></div>
              <div>
                <dt>Dates</dt>
                <dd><span className="nw in">June to</span> <span className="nw in">September 2022</span></dd>
              </div>
            </dl>
            <p>Built an analytics dashboard and deployed it on AWS.</p>
            <p className="w">Python, Django, Power BI</p>
            <div className="bar"><Barcode text="DivineAI" /></div>
          </li>
          <li className="lab s">
            <h4>HighRadius</h4>
            <dl className="f">
              <div><dt>Role</dt><dd>Web development intern</dd></div>
              <div>
                <dt>Dates</dt>
                <dd><span className="nw in">January to</span> <span className="nw in">April 2022</span></dd>
              </div>
            </dl>
            <p>
              Built an invoice app with search over 50,000+ records, and compared five models that predict payment dates.
            </p>
            <p className="w">React, Java Servlets, MySQL</p>
            <div className="bar"><Barcode text="HighRadius" /></div>
          </li>
          <li className="lab s">
            <h4>Bachelor’s (B.Tech)</h4>
            <dl className="f">
              <div><dt>Subject</dt><dd>Computer science</dd></div>
              <div>
                <dt>Dates</dt>
                <dd><span className="nw in">July 2019</span> to <span className="nw in">May 2023</span></dd>
              </div>
            </dl>
            <p>Kalinga Institute of Industrial Technology (KIIT). CGPA 8.77 out of&nbsp;10.</p>
            <div className="bar"><Barcode text="KIIT" /></div>
          </li>
        </ul>
      </div>
      <Skills />
    </section>
  );
}
