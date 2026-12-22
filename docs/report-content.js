/* Private PDF and public share-card models deliberately carry different fields. */
(function (root) {
  'use strict';
  function characters(text) {
    if (typeof Intl.Segmenter === 'function') {
      return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text),
        part => part.segment);
    }
    return Array.from(text);
  }
  function wrap(text, maxWidth, measure) {
    const result = [];
    for (const paragraph of text.split('\n')) {
      let line = '';
      for (const char of characters(paragraph)) {
        if (line && measure(line + char) > maxWidth) {
          const split = Math.max(line.lastIndexOf(' '), line.lastIndexOf('\t'));
          if (split >= 0 && line.slice(0, split + 1).trim()) {
            result.push(line.slice(0, split + 1));
            line = line.slice(split + 1);
          } else { result.push(line); line = ''; }
          if (line && measure(line + char) > maxWidth) { result.push(line); line = ''; }
        }
        line += char;
      }
      result.push(line);
    }
    return result;
  }
  function questionId(index) {
    return ['G', 'L', 'S'][Math.floor(index / 10)] + String(index % 10 + 1).padStart(2, '0');
  }
  function privateJournal(questions, records) {
    if (questions.length !== 30 || questions.some((_, index) => !records[index]?.text.trim())) {
      throw new Error('Keep all 30 memories before creating the complete journal.');
    }
    return questions.map((question, index) => ({ index, questionId: questionId(index),
      question, answer: records[index].text, color: records[index].color }));
  }
  function shareCards(questions, records, sharing) {
    const result = [];
    for (let index = 0; index < questions.length; index += 1) {
      const selection = sharing.entries[index];
      if (!selection?.included) continue;
      if (!records[index]?.text.trim()) throw new Error('A selected memory is no longer available.');
      if (!selection.excerpt.trim() || Array.from(selection.excerpt).length > 220) {
        throw new Error('Write an excerpt of 1–220 characters for every selected memory.');
      }
      result.push({ index, questionId: questionId(index), question: questions[index],
        excerpt: selection.excerpt, color: records[index].color, theme: sharing.theme });
    }
    return result;
  }
  function paginate(entries, measure) {
    const pages = [];
    let page;
    let y;
    const bottom = 1415;
    function newPage() { page = []; pages.push(page); y = 160; }
    newPage();
    for (const entry of entries) {
      const questionLines = wrap(entry.question, 864, text => measure(text, 'question'));
      if (y + questionLines.length * 43 + 95 > bottom) newPage();
      page.push({ type: 'label', text: entry.questionId, y, index: entry.index });
      y += 38;
      for (const text of questionLines) {
        page.push({ type: 'question', text, y, index: entry.index }); y += 43;
      }
      y += 22;
      const answerLines = wrap(entry.answer, 864, text => measure(text, 'answer'));
      for (const text of answerLines) {
        if (y + 36 > bottom) {
          newPage();
          page.push({ type: 'label', text: entry.questionId + ' · CONTINUED', y, index: entry.index });
          y += 45;
        }
        page.push({ type: 'answer', text, y, index: entry.index }); y += 36;
      }
      y += 55;
    }
    return pages;
  }
  const api = { wrap, privateJournal, shareCards, paginate, questionId };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MemoryReportContent = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
