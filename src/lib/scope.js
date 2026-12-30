// Listeners, timers and observers that all stop together, so an effect can
// start a behaviour and undo it completely.
export function createScope() {
  const abort = new AbortController();
  const observers = [];
  const live = () => !abort.signal.aborted;

  return {
    on(target, types, fn, options) {
      for (const type of types.split(" ")) {
        target.addEventListener(type, fn, { ...options, signal: abort.signal });
      }
    },
    after: (ms, fn) => setTimeout(() => live() && fn(), ms),
    every(ms, fn) {
      const id = setInterval(fn, ms);
      abort.signal.addEventListener("abort", () => clearInterval(id));
      return id;
    },
    frame: (fn) => requestAnimationFrame((time) => live() && fn(time)),
    observe(observer, target, options) {
      observers.push(observer);
      observer.observe(target, options);
    },
    then: (promise, done, failed) => promise.then((v) => live() && done(v), (e) => live() && failed?.(e)),
    end() {
      abort.abort();
      observers.forEach((observer) => observer.disconnect());
    },
  };
}
