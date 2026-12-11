import { Router } from 'express';
import { getCollections } from '../config/db.js';

const router = Router();
const recentWebhookDeliveries = [];

router.get('/', async (req, res) => {
  try {
    const { severity, status, search, limit = '100' } = req.query;
    const parsedLimit = Math.max(1, Math.min(500, Number.parseInt(limit, 10) || 100));

    const query = {};
    if (severity && severity !== 'all') {
      query.severity = severity;
    }
    if (status === 'unread') {
      query.read = { $ne: true };
    } else if (status === 'read') {
      query.read = true;
    } else if (status === 'resolved') {
      query.resolved = true;
    } else if (status === 'open') {
      query.resolved = { $ne: true };
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { message: regex },
        { deviceId: regex },
        { ruleName: regex },
        { metric: regex }
      ];
    }

    const { alerts } = getCollections();
    const [docs, totalCount, unreadCount, criticalCount] = await Promise.all([
      alerts.find(query).sort({ createdAt: -1 }).limit(parsedLimit).toArray(),
      alerts.countDocuments(),
      alerts.countDocuments({ read: { $ne: true } }),
      alerts.countDocuments({ severity: 'critical', resolved: { $ne: true } })
    ]);

    res.json({
      alerts: docs,
      summary: {
        total: totalCount,
        unread: unreadCount,
        criticalOpen: criticalCount
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/read', async (req, res) => {
  try {
    const { alerts } = getCollections();
    const read = req.body?.read !== undefined ? Boolean(req.body.read) : true;
    const result = await alerts.findOneAndUpdate(
      { alertId: req.params.id },
      { $set: { read, readAt: read ? new Date() : null } },
      { returnDocument: 'after' }
    );
    if (!result) {
      return res.status(404).json({ error: 'Alert not found.' });
    }
    res.json({ alert: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/resolve', async (req, res) => {
  try {
    const { alerts } = getCollections();
    const resolved = req.body?.resolved !== undefined ? Boolean(req.body.resolved) : true;
    const result = await alerts.findOneAndUpdate(
      { alertId: req.params.id },
      {
        $set: {
          resolved,
          read: true,
          resolvedAt: resolved ? new Date() : null,
          resolvedBy: resolved ? req.user?.email || 'operator' : null
        }
      },
      { returnDocument: 'after' }
    );
    if (!result) {
      return res.status(404).json({ error: 'Alert not found.' });
    }
    res.json({ alert: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/mark-all-read', async (req, res) => {
  try {
    const { alerts } = getCollections();
    const result = await alerts.updateMany(
      { read: { $ne: true } },
      { $set: { read: true, readAt: new Date() } }
    );
    res.json({ modifiedCount: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/', async (req, res) => {
  try {
    const { alerts } = getCollections();
    const result = await alerts.deleteMany({});
    res.json({ deletedCount: result.deletedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export const webhookRouter = Router();

/**
 * Built-in local webhook receiver so users can verify outbound Webhook Action nodes immediately.
 */
webhookRouter.post('/test-receiver', (req, res) => {
  const entry = {
    receivedAt: new Date().toISOString(),
    payload: req.body
  };
  recentWebhookDeliveries.unshift(entry);
  if (recentWebhookDeliveries.length > 50) {
    recentWebhookDeliveries.pop();
  }
  res.status(200).json({ ok: true, receivedAt: entry.receivedAt });
});

webhookRouter.get('/test-receiver', (req, res) => {
  res.json({ deliveries: recentWebhookDeliveries });
});

export default router;
