export const SAMPLE_CASES = [
  {
    id: 'CASE-101',
    title: 'Acute Chest Tightness + Diaphoresis',
    patient: { age: 58, sex: 'M', allergies: ['Penicillin'], currentMeds: ['Warfarin', 'Lisinopril'] },
    vitals: { hr: 112, bp: '92/58', spo2: 93, tempC: 37.1, rr: 24 },
    symptoms: 'Crushing substernal chest pain radiating to left jaw for 25 minutes with cold sweats and shortness of breath. Took extra aspirin 325mg at home.',
  },
  {
    id: 'CASE-102',
    title: 'Pediatric High Fever + Neck Stiffness',
    patient: { age: 7, sex: 'F', allergies: ['Sulfa'], currentMeds: ['None'] },
    vitals: { hr: 136, bp: '96/62', spo2: 97, tempC: 39.8, rr: 26 },
    symptoms: 'Sudden 39.8C fever, photophobia, severe headache, and neck stiffness since this morning.',
  },
  {
    id: 'CASE-103',
    title: 'Post-Op Cough + Drug Interaction Check',
    patient: { age: 44, sex: 'F', allergies: ['Codeine'], currentMeds: ['Sertraline', 'Sumatriptan'] },
    vitals: { hr: 84, bp: '122/78', spo2: 98, tempC: 37.4, rr: 16 },
    symptoms: 'Mild dry cough and tension headache for 2 days. Asking if tramadol or dextromethorphan is safe to add.',
  },
];

const RED_FLAG_RULES = [
  {
    id: 'RF-ACS',
    pattern: /chest\s*(pain|tightness|pressure)|radiating\s*to\s*(left\s*)?(arm|jaw)|diaphoresis|cold\s*sweats/i,
    esi: 1,
    alert: 'Possible Acute Coronary Syndrome (ACS) — Immediate 12-lead ECG & cardiac troponin protocol.',
  },
  {
    id: 'RF-MENINGITIS',
    pattern: /neck\s*stiffness|photophobia|petechial|altered\s*mental|unresponsive|seizure/i,
    esi: 1,
    alert: 'Neurological / Meningeal Red Flag — Immediate isolation, blood cultures & urgent physician eval.',
  },
  {
    id: 'RF-RESP',
    pattern: /shortness\s*of\s*breath|dyspnea|stridor|cyanosis|unable\s*to\s*speak/i,
    esi: 2,
    alert: 'Acute Respiratory Distress — Continuous pulse oximetry & airway readiness.',
  },
  {
    id: 'RF-SEPSIS',
    pattern: /rigors|chills|hypotension|confusion/i,
    esi: 2,
    alert: 'SIRS / Sepsis Screen Triggered — Obtain lactate & IV access.',
  },
];

const INTERACTION_MATRIX = [
  {
    a: 'warfarin',
    b: 'aspirin',
    severity: 'HIGH',
    note: 'Warfarin + Aspirin significantly elevates GI and intracranial bleeding risk; flag for immediate INR check.',
  },
  {
    a: 'sertraline',
    b: 'tramadol',
    severity: 'HIGH',
    note: 'Sertraline (SSRI) + Tramadol carries Serotonin Syndrome & lowered seizure threshold risk.',
  },
  {
    a: 'sertraline',
    b: 'sumatriptan',
    severity: 'MODERATE',
    note: 'Concurrent SSRI + Triptan requires monitoring for serotonin excess (agitation, hyperreflexia, tachycardia).',
  },
  {
    a: 'sertraline',
    b: 'dextromethorphan',
    severity: 'MODERATE',
    note: 'SSRI + Dextromethorphan can precipitate serotonergic toxicity; prefer non-serotonergic cough relief.',
  },
];

export function evaluateTriage(input) {
  const symptoms = String(input?.symptoms || '').trim();
  const vitals = input?.vitals || {};
  const patient = input?.patient || {};
  const meds = Array.isArray(patient.currentMeds) ? patient.currentMeds : [];
  const allergies = Array.isArray(patient.allergies) ? patient.allergies : [];

  const redFlags = [];
  let minEsi = 4;

  for (const rule of RED_FLAG_RULES) {
    if (rule.pattern.test(symptoms)) {
      redFlags.push({ id: rule.id, esi: rule.esi, alert: rule.alert });
      if (rule.esi < minEsi) minEsi = rule.esi;
    }
  }

  // Deterministic vital-sign threshold guards
  const spo2 = Number(vitals.spo2 ?? 98);
  const hr = Number(vitals.hr ?? 80);
  const tempC = Number(vitals.tempC ?? 37.0);
  if (spo2 < 92) {
    redFlags.push({ id: 'VIT-HYPOXIA', esi: 1, alert: `Hypoxemia detected (SpO2 ${spo2}% < 92%).` });
    minEsi = 1;
  } else if (spo2 < 95) {
    redFlags.push({ id: 'VIT-SPO2', esi: 2, alert: `Borderline oxygenation (SpO2 ${spo2}%).` });
    minEsi = Math.min(minEsi, 2);
  }
  if (hr >= 120 || hr <= 45) {
    redFlags.push({ id: 'VIT-HR', esi: 2, alert: `Abnormal heart rate (${hr} bpm).` });
    minEsi = Math.min(minEsi, 2);
  }
  if (tempC >= 39.5) {
    redFlags.push({ id: 'VIT-FEVER', esi: 2, alert: `High-grade fever (${tempC}°C >= 39.5°C).` });
    minEsi = Math.min(minEsi, 2);
  }

  // Extract candidate meds mentioned in symptoms for interaction screening
  const combinedMeds = [...meds.map((m) => String(m).toLowerCase())];
  for (const candidate of ['aspirin', 'tramadol', 'dextromethorphan', 'ibuprofen', 'codeine']) {
    if (symptoms.toLowerCase().includes(candidate) && !combinedMeds.includes(candidate)) {
      combinedMeds.push(candidate);
    }
  }

  const interactions = [];
  for (const rule of INTERACTION_MATRIX) {
    if (combinedMeds.includes(rule.a) && combinedMeds.includes(rule.b)) {
      interactions.push({ pair: `${rule.a} + ${rule.b}`, severity: rule.severity, note: rule.note });
    }
  }

  const allergyWarnings = allergies
    .filter((a) => a && String(a).toLowerCase() !== 'none')
    .filter((a) => symptoms.toLowerCase().includes(String(a).toLowerCase()))
    .map((a) => `Allergy Alert: Patient has documented ${a} allergy.`);

  const esiLabels = {
    1: 'ESI-1 (Immediate Resuscitation)',
    2: 'ESI-2 (Emergent — <10 min)',
    3: 'ESI-3 (Urgent — <30 min)',
    4: 'ESI-4 (Less Urgent)',
    5: 'ESI-5 (Non-Urgent)',
  };

  const soapNote = {
    subjective: symptoms || 'No chief complaint provided.',
    objective: `Age ${patient.age ?? '?'} ${patient.sex ?? ''} | HR ${hr} | BP ${vitals.bp ?? 'N/A'} | SpO2 ${spo2}% | Temp ${tempC}°C | Meds: ${meds.join(', ') || 'None'}`,
    assessment:
      redFlags.length > 0
        ? `${esiLabels[minEsi]}. ${redFlags.map((r) => r.alert).join(' ')}`
        : `${esiLabels[minEsi]}. No immediate life-threatening red flags detected; standard intake evaluation.`,
    plan: [
      'Clinician verification required prior to any diagnostic or medication order (Human-in-the-Loop Guardrail).',
      ...redFlags.map((r) => `Protocol [${r.id}]: ${r.alert}`),
      ...interactions.map((i) => `Pharmacy Check [${i.severity}]: ${i.note}`),
      ...allergyWarnings,
    ],
  };

  return {
    esiLevel: minEsi,
    esiLabel: esiLabels[minEsi],
    confidence: redFlags.length > 0 ? 0.94 : 0.86,
    redFlags,
    interactions,
    allergyWarnings,
    guardrails: {
      prescribingBlocked: true,
      humanSignOffRequired: true,
      deterministicRulesEvaluated: RED_FLAG_RULES.length + INTERACTION_MATRIX.length,
    },
    soapNote,
    evaluatedAt: new Date().toISOString(),
  };
}
