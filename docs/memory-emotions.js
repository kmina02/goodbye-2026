/* Stable color indices preserve the prototype's previously saved colors.
 * Older records have no emotion: their meaning stays unconfirmed until chosen.
 */
(function (root) {
  'use strict';

  const PALETTE = Object.freeze([
    Object.freeze({ id: 'happiness', label: 'Happiness', color: '#f3ca52' }),
    Object.freeze({ id: 'fear', label: 'Fear', color: '#ab81d5' }),
    Object.freeze({ id: 'disgust', label: 'Disgust', color: '#80c76b' }),
    Object.freeze({ id: 'anger', label: 'Anger', color: '#e56558' }),
    Object.freeze({ id: 'sadness', label: 'Sadness', color: '#6ca9e9' }),
  ]);
  const DISPLAY_ORDER = Object.freeze([0, 4, 3, 1, 2]);

  function confirmedEmotion(record) {
    if (!record || !Number.isInteger(record.color)) return null;
    const emotion = PALETTE[record.color];
    const selected = record.emotion === 'joy' && record.color === 0
      ? 'happiness' : record.emotion;
    return emotion && emotion.id === selected ? emotion : null;
  }

  const api = { PALETTE, DISPLAY_ORDER, confirmedEmotion };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MemoryEmotions = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
