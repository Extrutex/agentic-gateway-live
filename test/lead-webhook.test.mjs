// Lead-Webhook (ops/lead-webhook/Code.gs): KI-Entwurf mit nachgebauten Google-Diensten. Ausführen: node --test test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CODE = readFileSync(new URL('../ops/lead-webhook/Code.gs', import.meta.url), 'utf8');
const ENTWURF = 'Guten Tag, danke für Ihre Anfrage. Mit freundlichen Grüßen, Sebastian Windt';

function lauf(antwort) {
  const entwuerfe = [], fehler = [], payloads = [];
  const props = new Map([['ANTHROPIC_API_KEY', 'test-schluessel']]);
  const ctx = vm.createContext({
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v) }) },
    Utilities: { formatDate: () => '20261128' },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    UrlFetchApp: { fetch: (_u, o) => { payloads.push(JSON.parse(o.payload)); return { getResponseCode: () => 200, getContentText: () => JSON.stringify(antwort) }; } },
    GmailApp: { getAliases: () => [], createDraft: (an, _betreff, text) => entwuerfe.push({ an, text }) },
    console: { error: (m) => fehler.push(m), log() {} },
  });
  vm.runInContext(CODE, ctx);
  vm.runInContext('draftReply_({ typ: "kontakt", email: "kunde@example.org", firma: "Muster GmbH", nachricht: "Was kostet die Einrichtung?" })', ctx);
  return { entwuerfe, fehler, payloads };
}

test('KI-Entwurf: Denkblock vor dem Text (Sonnet 5.5 denkt standardmäßig) → Entwurf wird trotzdem angelegt', () => {
  const r = lauf({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text: ENTWURF }] });
  assert.deepEqual(r.entwuerfe.map((e) => e.text), [ENTWURF]);
  assert.ok(r.payloads[0].max_tokens >= 4000, 'Platz für Denken und Antwort');
});

test('KI-Entwurf: Antwort ohne Denkblock → Entwurf', () => {
  const r = lauf({ stop_reason: 'end_turn', content: [{ type: 'text', text: ENTWURF }] });
  assert.equal(r.entwuerfe.length, 1);
});

test('KI-Entwurf: abgeschnitten (max_tokens) → kein halber Entwurf, Meldung im Protokoll', () => {
  const r = lauf({ stop_reason: 'max_tokens', content: [{ type: 'text', text: 'Guten Tag, danke' }] });
  assert.equal(r.entwuerfe.length, 0);
  assert.match(r.fehler.join(' '), /abgeschnitten/);
});

test('KI-Entwurf: KEINENTWURF (Spam) → nichts angelegt', () => {
  const r = lauf({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'KEINENTWURF' }] });
  assert.equal(r.entwuerfe.length, 0);
});
