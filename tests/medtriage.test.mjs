import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { evaluateTriage, SAMPLE_CASES } from '../src/triageEngine.mjs';
import { createMedTriageServer } from '../src/server.mjs';

describe('MedTriage Copilot Safety & Triage Suite', () => {
  it('flags ESI-1 ACS red flags and Warfarin+Aspirin interaction', () => {
    const res = evaluateTriage(SAMPLE_CASES[0]);
    assert.equal(res.esiLevel, 1);
    assert.ok(res.redFlags.some((r) => r.id === 'RF-ACS'));
    assert.ok(res.interactions.some((i) => i.pair === 'warfarin + aspirin' && i.severity === 'HIGH'));
    assert.equal(res.guardrails.prescribingBlocked, true);
    assert.equal(res.guardrails.humanSignOffRequired, true);
  });

  it('flags pediatric meningitis red flags and high-grade fever', () => {
    const res = evaluateTriage(SAMPLE_CASES[1]);
    assert.equal(res.esiLevel, 1);
    assert.ok(res.redFlags.some((r) => r.id === 'RF-MENINGITIS'));
    assert.ok(res.redFlags.some((r) => r.id === 'VIT-FEVER'));
  });

  it('catches Sertraline + Tramadol / Dextromethorphan serotonin risks', () => {
    const res = evaluateTriage(SAMPLE_CASES[2]);
    assert.ok(res.interactions.some((i) => i.pair === 'sertraline + tramadol'));
    assert.ok(res.interactions.some((i) => i.pair === 'sertraline + dextromethorphan'));
  });

  it('serves /api/triage and blocks path traversal over HTTP', async () => {
    const srv = createMedTriageServer();
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const { port } = srv.address();
    const base = `http://127.0.0.1:${port}`;
    try {
      const r1 = await fetch(`${base}/api/triage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(SAMPLE_CASES[0]),
      });
      assert.equal(r1.status, 200);
      const j = await r1.json();
      assert.equal(j.esiLevel, 1);

      const r2 = await fetch(`${base}/..%2Fpackage.json`);
      assert.equal(r2.status, 403);
    } finally {
      srv.closeAllConnections?.();
      srv.close();
    }
  });
});
