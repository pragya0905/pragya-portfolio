import { CERTIFICATIONS } from "../data/content";
import { OutLink } from "./OutLink";

export function Skills() {
  return (
    <section className="lab sk" id="skills" aria-labelledby="h-skills">
      <h2 id="h-skills">What I work with</h2>
      <p><b>Bold</b>: used at Amazon</p>
      <dl className="tools">
        <div>
          <dt>Backend</dt>
          <dd><b>Java, Spring Boot, Python</b>, Node.js, Flask, FastAPI, MySQL, SQLite, Docker</dd>
        </div>
        <div>
          <dt>AI</dt>
          <dd>
            Claude API, RAG, embeddings, local models (Ollama), testing and checking AI
            answers, <span className="nw">scikit-learn</span>
          </dd>
        </div>
        <div>
          <dt>AWS</dt>
          <dd><b>Lambda, EC2, DynamoDB, SQS, SNS, ECS</b>, S3, Cognito, CloudFront, CloudWatch</dd>
        </div>
        <div><dt>Frontend</dt><dd><b>React, TypeScript</b>, JavaScript, GSAP, Tailwind CSS</dd></div>
      </dl>
      <details>
        <summary><u>{CERTIFICATIONS.length} Coursera certificates, 5 in generative AI</u></summary>
        
        <ul role="list">{CERTIFICATIONS.map(({ name, issuer, url }) => (
              <li key={url}>
                <OutLink href={url}>{name}</OutLink>{" "}
                <span>{issuer}{url.includes("/professional-cert/") && ", professional certificate"}</span>
              </li>
            ))}</ul>
      </details>
    </section>
  );
}
