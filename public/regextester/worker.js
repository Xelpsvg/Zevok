'use strict';
self.onmessage = event => {
  const { pattern, flags, sample } = event.data || {};
  try {
    if (typeof pattern !== 'string' || pattern.length > 300) throw new Error('Düzenli ifade en fazla 300 karakter olabilir.');
    if (typeof sample !== 'string' || sample.length > 12000) throw new Error('Örnek metin en fazla 12.000 karakter olabilir.');
    if (typeof flags !== 'string' || !/^[dgimsuvy]*$/.test(flags) || new Set(flags).size !== flags.length) throw new Error('Bayraklar geçersiz veya yinelenmiş.');
    const regex = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g');
    const matches = []; let match;
    while ((match = regex.exec(sample)) !== null) {
      matches.push({ value: match[0], index: match.index, groups: match.slice(1, 8) });
      if (matches.length >= 100) break;
      if (match[0] === '') regex.lastIndex++;
    }
    self.postMessage({ ok: true, matches, truncated: matches.length >= 100 });
  } catch (error) { self.postMessage({ ok: false, error: error.message || 'Regex işlenemedi.' }); }
};
