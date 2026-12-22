'use strict';
/* Minimal BPE tokenizer for the pruned Gemma tokenizer.json (24k vocab).
   Normalizer: ' ' -> '▁'. Byte fallback for unknown chars. Added tokens split first. */
class MunshiTokenizer {
  constructor(tokJson) {
    this.vocab = tokJson.model.vocab;                 // token -> id
    this.id2tok = [];
    for (const [t, i] of Object.entries(this.vocab)) this.id2tok[i] = t;
    this.ranks = new Map();
    tokJson.model.merges.forEach((m, i) => {
      const a = Array.isArray(m) ? m[0] : m.split(' ')[0];
      const b = Array.isArray(m) ? m[1] : m.split(' ').slice(1).join(' ');
      this.ranks.set(a + '\u0001' + b, i);
    });
    this.added = (tokJson.added_tokens || [])
      .map(a => ({content: a.content, id: a.id}))
      .sort((x, y) => y.content.length - x.content.length);
    this.cache = new Map();
  }
  bpeChunk(text) {
    // text already space->▁ normalized, no added tokens inside
    let word = Array.from(text);
    if (word.length === 0) return [];
    const key = text;
    if (this.cache.has(key)) return this.cache.get(key);
    while (word.length > 1) {
      let bestRank = Infinity, bestPair = null;
      for (let i = 0; i < word.length - 1; i++) {
        const r = this.ranks.get(word[i] + '\u0001' + word[i + 1]);
        if (r !== undefined && r < bestRank) { bestRank = r; bestPair = [word[i], word[i + 1]]; }
      }
      if (!bestPair) break;
      const [a, b] = bestPair, merged = a + b, next = [];
      for (let i = 0; i < word.length; i++) {
        if (i < word.length - 1 && word[i] === a && word[i + 1] === b) { next.push(merged); i++; }
        else next.push(word[i]);
      }
      word = next;
    }
    const ids = [];
    const enc = new TextEncoder();
    for (const tok of word) {
      const id = this.vocab[tok];
      if (id !== undefined) ids.push(id);
      else for (const byte of enc.encode(tok)) {
        const bt = '<0x' + byte.toString(16).toUpperCase().padStart(2, '0') + '>';
        ids.push(this.vocab[bt] !== undefined ? this.vocab[bt] : 3);
      }
    }
    this.cache.set(key, ids);
    return ids;
  }
  encode(text) {
    // split out added tokens
    let parts = [text];
    for (const a of this.added) {
      const next = [];
      for (const p of parts) {
        if (typeof p !== 'string') { next.push(p); continue; }
        let rest = p;
        while (true) {
          const idx = rest.indexOf(a.content);
          if (idx < 0) { if (rest) next.push(rest); break; }
          if (idx > 0) next.push(rest.slice(0, idx));
          next.push(a.id);
          rest = rest.slice(idx + a.content.length);
        }
      }
      parts = next;
    }
    const ids = [];
    for (const p of parts) {
      if (typeof p === 'number') ids.push(p);
      else ids.push(...this.bpeChunk(p.replaceAll(' ', '▁')));
    }
    return ids;
  }
  decode(ids) {
    const bytes = [];
    let out = '';
    const flush = () => {
      if (bytes.length) { out += new TextDecoder().decode(new Uint8Array(bytes)); bytes.length = 0; }
    };
    for (const id of ids) {
      const tok = this.id2tok[id];
      if (tok === undefined) continue;
      const m = /^<0x([0-9A-Fa-f]{2})>$/.exec(tok);
      if (m) { bytes.push(parseInt(m[1], 16)); continue; }
      flush();
      out += tok;
    }
    flush();
    return out.replaceAll('▁', ' ');
  }
}
if (typeof module !== 'undefined') module.exports = {MunshiTokenizer};
