
import { db, now } from './db.js';

const operators = {
  '>': (a, b) => a > b,
  '>=': (a, b) => a >= b,
  '<': (a, b) => a < b,
  '<=': (a, b) => a <= b,
  '==': (a, b) => a === b,
  '!=': (a, b) => a !== b
};

const getRules = db.prepare(
  'SELECT * FROM rules WHERE enabled = 1 AND metric = ?'
);

const getState = db.prepare(`
  SELECT is_active FROM rule_states
  WHERE rule_id = ? AND device_id = ?
`);

const insertAlert = db.prepare(`
  INSERT INTO alerts
  (rule_id, device_id, message, severity, value, created_at)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const getAlert = db.prepare(
  'SELECT * FROM alerts WHERE id = ?'
);

const activateState = db.prepare(`
  INSERT INTO rule_states
  (rule_id, device_id, is_active, updated_at)
  VALUES (?, ?, 1, ?)
  ON CONFLICT(rule_id, device_id)
  DO UPDATE SET
    is_active = 1,
    updated_at = excluded.updated_at
`);

const deactivateState = db.prepare(`
  UPDATE rule_states
  SET is_active = 0, updated_at = ?
  WHERE rule_id = ? AND device_id = ?
`);

const processReading = db.transaction((reading) => {
  const rules = getRules.all(reading.metric);
  const created = [];

  for (const rule of rules) {
    const compare = operators[rule.operator];

    if (!compare) {
      throw new Error(`Unsupported rule operator: ${rule.operator}`);
    }

    const violated = compare(
      Number(reading.value),
      Number(rule.threshold)
    );

    const state = getState.get(rule.id, reading.deviceId);

    if (violated) {
      if (!state || state.is_active === 0) {
        const message =
          `${rule.name}: ${reading.metric.replaceAll('_', ' ')} is ` +
          `${reading.value}${reading.unit ? ` ${reading.unit}` : ''} ` +
          `(${rule.operator} ${rule.threshold})`;

        const result = insertAlert.run(
          rule.id,
          reading.deviceId,
          message,
          rule.severity,
          reading.value,
          now()
        );

        created.push(getAlert.get(result.lastInsertRowid));
      }

      activateState.run(
        rule.id,
        reading.deviceId,
        now()
      );

    } else if (state?.is_active === 1) {
      deactivateState.run(
        now(),
        rule.id,
        reading.deviceId
      );
    }
  }

  return created;
});

export function evaluateRules(reading) {
  return processReading(reading);
}
