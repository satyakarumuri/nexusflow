import { db, now } from './db.js';

const operators = {
  '>': (a,b) => a > b,
  '>=': (a,b) => a >= b,
  '<': (a,b) => a < b,
  '<=': (a,b) => a <= b,
  '==': (a,b) => a === b,
  '!=': (a,b) => a !== b
};

export function evaluateRules(reading) {
  const rules = db.prepare(
    'SELECT * FROM rules WHERE enabled = 1 AND metric = ?'
  ).all(reading.metric);

  const created = [];

  for (const rule of rules) {
    const violated = operators[rule.operator]?.(
      Number(reading.value),
      Number(rule.threshold)
    );

    const state = db.prepare(`
      SELECT is_active FROM rule_states
      WHERE rule_id = ? AND device_id = ?
    `).get(rule.id, reading.deviceId);

    if (violated) {
      if (!state || state.is_active === 0) {
        const message = `${rule.name}: ${reading.metric.replaceAll('_',' ')} is ${reading.value}${reading.unit ? ` ${reading.unit}` : ''} (${rule.operator} ${rule.threshold})`;

        const result = db.prepare(`
          INSERT INTO alerts
          (rule_id,device_id,message,severity,value,created_at)
          VALUES (?,?,?,?,?,?)
        `).run(
          rule.id,
          reading.deviceId,
          message,
          rule.severity,
          reading.value,
          now()
        );

        created.push(
          db.prepare('SELECT * FROM alerts WHERE id = ?')
            .get(result.lastInsertRowid)
        );
      }

      db.prepare(`
        INSERT INTO rule_states
        (rule_id,device_id,is_active,updated_at)
        VALUES (?,?,1,?)
        ON CONFLICT(rule_id,device_id)
        DO UPDATE SET is_active=1, updated_at=excluded.updated_at
      `).run(rule.id, reading.deviceId, now());

    } else if (state?.is_active === 1) {
      db.prepare(`
        UPDATE rule_states
        SET is_active=0, updated_at=?
        WHERE rule_id=? AND device_id=?
      `).run(now(), rule.id, reading.deviceId);
    }
  }

  return created;
}
