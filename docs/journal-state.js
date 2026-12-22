/* Versioned local state, compatible with the original six-or-more saved memories. */
(function (root) {
  'use strict';
  const validId = key => /^(0|[1-9]\d?)$/.test(key) && Number(key) < 30;
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const length = text => Array.from(text).length;
  function recordsValid(records) {
    return object(records) && Object.entries(records).every(([key, value]) => validId(key)
      && object(value) && typeof value.text === 'string' && value.text.trim()
      && length(value.text) <= 5000 && Number.isInteger(value.color)
      && value.color >= 0 && value.color < 5);
  }
  function draftsValid(drafts) {
    return object(drafts) && Object.entries(drafts).every(([key, value]) => validId(key)
      && object(value) && typeof value.text === 'string' && length(value.text) <= 5000
      && (value.color === null || (Number.isInteger(value.color) && value.color >= 0 && value.color < 5)));
  }
  function emptySharing() { return { entries: {}, theme: 'plum', includeCover: false }; }
  function sharingValid(sharing) {
    return object(sharing) && ['plum', 'butter', 'rose'].includes(sharing.theme)
      && typeof sharing.includeCover === 'boolean' && object(sharing.entries)
      && Object.entries(sharing.entries).every(([key, value]) => validId(key) && object(value)
        && typeof value.included === 'boolean' && typeof value.excerpt === 'string'
        && length(value.excerpt) <= 220);
  }
  function read(raw) {
    if (!raw) return { records: {}, drafts: {}, current: null, sharing: emptySharing() };
    const data = JSON.parse(raw);
    if (!object(data) || !recordsValid(data.records)) throw new Error('Invalid saved memories.');
    if (data.version === 1) {
      return { records: data.records, drafts: {}, current: null, sharing: emptySharing() };
    }
    if (data.version !== 2 || !draftsValid(data.drafts) || !sharingValid(data.sharing)
      || !(data.current === null || (Number.isInteger(data.current) && data.current >= 0 && data.current < 30))) {
      throw new Error('Unsupported or invalid saved state.');
    }
    return { records: data.records, drafts: data.drafts, current: data.current, sharing: data.sharing };
  }
  function serialize(state) {
    const data = { version: 2, records: state.records, drafts: state.drafts,
      current: state.current, sharing: state.sharing };
    read(JSON.stringify(data));
    return JSON.stringify(data);
  }
  function resumeQuestion(state) {
    if (state.current !== null && state.drafts[state.current]?.text.trim()) return state.current;
    const key = Object.keys(state.drafts).find(id => state.drafts[id].text.trim());
    return key === undefined ? null : Number(key);
  }
  // Legacy IDs 0–9 and 20–29 become 0–19. The legacy storage key stays untouched.
  function migrateToTwenty(state) {
    const mapId = id => id < 10 ? id : id >= 20 ? id - 10 : null;
    function remap(values) {
      return Object.fromEntries(Object.entries(values).flatMap(([key, value]) => {
        const id = mapId(Number(key));
        return id === null ? [] : [[id, value]];
      }));
    }
    return { records: remap(state.records), drafts: remap(state.drafts),
      current: state.current === null ? null : mapId(state.current),
      sharing: { ...state.sharing, entries: remap(state.sharing.entries) } };
  }
  const api = { read, serialize, recordsValid, draftsValid, emptySharing, resumeQuestion, migrateToTwenty };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MemoryJournalState = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
