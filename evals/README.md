# Testing PJ

Measures how often PJ says something the sources don't support, and how often its answer matches a good one.

- `QUESTIONS.md` lists the 60 questions and what a good answer says. `cases.json` is the same list for the scripts, so change both together.
- 20 questions are held back. Don't run them while adjusting PJ, only for a final score.
- Results go in `results/`, which isn't committed.

## Run it

You need AWS credentials for the chatbot's account, and the `claude` command signed in.

```bash
node evals/score.mjs --self-test                                    # is the scorer working?
node evals/run.mjs my-run --versions live,no-grounding-rule           # ask PJ, well under $0.001 an answer
node evals/score.mjs my-run                                         # score the answers
node evals/run.mjs my-run --versions live,no-grounding-rule --held-back   # final score only
```

Both scripts can be run again after a failure. They skip what's already done.

## How it works

`run.mjs` calls the deployed Lambda directly and plays the browser's part when PJ scrolls the page or sends the resume. It names a version (`live`, or `no-grounding-rule` for PJ without the rule about sticking to its notes) in a field that web requests can't set. These calls skip the hourly limit and aren't counted as visits. One run stops at $0.25.

`score.mjs` gives Claude Sonnet 5.6 PJ's knowledge, its case studies, and the public documents in `lambda/chatbot/sources.json`. It sees every answer to a question together, shuffled and unlabelled, and marks each on two things:

- **Unsupported claims:** facts about Pragya or her work that the sources don't back up. "I don't know" isn't one.
- **Matches a good answer:** yes, partly or no.

## Reading the results

Three answers to one question tend to be alike, so 120 answers tell you less than 120 separate questions would. Treat small gaps between versions as noise. Cut-off answers and failed calls are reported separately, never as wrong answers.
