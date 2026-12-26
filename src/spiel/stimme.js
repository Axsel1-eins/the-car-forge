/* Stimme der Box: nutzt die Sprachausgabe des Browsers. Dazu Knacken am Anfang und Ende, leiser Motor beim Sprechen und Untertitel.
   Die Sprachausgabe lässt sich nicht durch den eigenen Klang schicken, darum liegt das Funkrauschen daneben, nicht auf der Stimme. */
const $ = s => document.querySelector(s), { min, max } = Math;
export const SPRACHEN = [['de', 'Deutsch'], ['en', 'Englisch']];
export class Stimme {
  constructor(set, klang) { this.set = set; this.klang = klang; this.S = window.speechSynthesis || null; this.liste = []; this.spricht = null; this.nr = 0; this.geweckt = false; if (this.S) { const l = () => { this.liste = this.S.getVoices(); this.neu?.(); }; l(); this.S.addEventListener?.('voiceschanged', l); } }
  /* Stimmen einer Sprache. Solche auf dem Gerät zuerst: Die anderen schicken den Text zum Hersteller ins Internet */
  stimmen(k = this.set.funkSprache) { return this.liste.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(k)).sort((a, b) => b.localService - a.localService || (b.default - a.default)); }
  stimme() { const l = this.stimmen(); return l.find(v => v.voiceURI === this.set.funkStimme) || l.find(v => v.localService) || null; }
  /* Handys erlauben Sprache erst nach einem Tipp des Spielers */
  wecken() { if (this.geweckt || !this.S || !this.set.funkStimmeAn) return; this.geweckt = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; this.S.speak(u); } catch { /* egal */ } }
  /* m: Meldung aus funk.js. fertig: wird genau einmal gerufen */
  sag(m, fertig = () => {}) {
    const nr = ++this.nr, k = this.set.funkSprache === 'en' ? 1 : 0, v = this.set.funkStimmeAn && this.S ? this.stimme() : null; let aus = false; clearTimeout(this.uhr); this.spricht = m; this.zeig(m); this.klang.funk(true, m.prio); const ende = () => { if (aus) return; aus = true; if (nr !== this.nr) return; clearTimeout(this.uhr); this.spricht = null; this.klang.funk(false); this.uhr = setTimeout(() => { if (nr === this.nr) this.zeig(null); }, 900); fertig(); };
    if (v && this.set.funkLaut * this.set.ton > 0) { try { this.S.cancel(); const u = this.u = new SpeechSynthesisUtterance(m.laut[k]); u.voice = v; u.lang = v.lang; u.rate = m.prio === 3 ? 1.2 : 1.1; u.pitch = m.prio === 3 ? 1.06 : 1; u.volume = min(1, this.set.funkLaut * min(1, this.set.ton * 1.4)); u.onend = ende; u.onerror = () => { setTimeout(ende, max(0, m.dauer * 1000)); }; setTimeout(() => { if (nr === this.nr) this.S.speak(u); }, 130); this.uhr = setTimeout(ende, (m.dauer + 5) * 1000); return; } catch { /* dann eben nur Text */ } } this.uhr = setTimeout(ende, m.dauer * 1000);
  }
  still() { this.nr++; clearTimeout(this.uhr); this.S?.cancel(); if (this.spricht) this.klang.funk(false); this.spricht = null; this.zeig(null); }
  zeig(m) { const f = $('#funk'), s = this.set.funkText; if (!m || s === 'aus') { f.hidden = true; return; } f.hidden = false; f.className = 'p' + m.prio; f.querySelector('p').textContent = m.text[s === 'en' ? 1 : 0]; }
}
