/* Session shuffle bag for unanswered prompts. Randomness is injectable for tests. */
(function (root) {
  'use strict';

  function createPicker(random = Math.random) {
    let bag = [];
    let last = null;

    function shuffled(values) {
      const result = values.slice();
      for (let i = result.length - 1; i > 0; i -= 1) {
        const sample = random();
        if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
          throw new RangeError('Random source must return a number in [0, 1).');
        }
        const j = Math.floor(sample * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
      }
      return result;
    }

    function next(available, avoid = last) {
      const unique = [...new Set(available)];
      const eligible = new Set(unique);
      bag = bag.filter(id => eligible.has(id));
      if (!unique.length) {
        bag = [];
        return null;
      }
      if (!bag.length) bag = shuffled(unique);
      // A manually opened question can still be in the bag. Avoid returning it
      // immediately when another unanswered prompt is available.
      if (bag.length === 1 && bag[0] === avoid && unique.length > 1) {
        bag = shuffled(unique.filter(id => id !== avoid));
      }
      if (bag.length > 1 && bag.at(-1) === avoid) {
        [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]];
      }
      last = bag.pop();
      return last;
    }

    function reset() {
      bag = [];
      last = null;
    }

    return { next, reset };
  }

  const api = { createPicker };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MemoryQuestionDraw = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
