import { Router } from 'express';
import { getCollections, getTimeSeriesStats } from '../config/db.js';
import { ingestTelemetry, getIngestionMetrics } from '../services/ingestionService.js';
import { getActivePipelineCount } from '../services/ruleManager.js';
import { getConnectedClientCount } from '../ws/wsServer.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

const RANGE_MS_MAP = {
  '15m': 15 * 60 * 1000,
  '1h': 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  daily: 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  monthly: 30 * 24 * 60 * 60 * 1000
};

/**
 * POST /api/telemetry
 * Accepts either a single telemetry object or { readings: [...] } batch for high-speed ingestion.
 */
router.post('/', async (req, res) => {
  try {
    const payload = Array.isArray(req.body?.readings)
      ? req.body.readings
      : Array.isArray(req.body)
      ? req.body
      : req.body;

    const result = await ingestTelemetry(payload);
    res.status(202).json({
      status: 'accepted',
      ...result
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * GET /api/telemetry/recent?deviceId=turbine-01&limit=100&range=1h
 * Queries recent telemetry readings from the MongoDB Time-Series collection.
 */
router.get('/recent', requireAuth, async (req, res) => {
  try {
    const { deviceId, limit = '100', from, to, range } = req.query;
    const parsedLimit = Math.max(1, Math.min(2000, Number.parseInt(limit, 10) || 100));

    const query = {};
    if (deviceId && deviceId !== 'all' && deviceId !== '*') {
      query['meta.deviceId'] = deviceId;
    }

    if (from || to) {
      query.timestamp = {};
      if (from) query.timestamp.$gte = new Date(from);
      if (to) query.timestamp.$lte = new Date(to);
    } else if (range && RANGE_MS_MAP[range]) {
      query.timestamp = { $gte: new Date(Date.now() - RANGE_MS_MAP[range]) };
    }

    const { telemetry } = getCollections();
    const docs = await telemetry
      .find(query)
      .sort({ timestamp: -1 })
      .limit(parsedLimit)
      .toArray();

    // Return chronological order for time-series charts
    docs.reverse();
    res.json({
      count: docs.length,
      readings: docs.map((d) => ({
        deviceId: d.meta?.deviceId,
        deviceType: d.meta?.deviceType,
        timestamp: d.timestamp,
        metrics: d.metrics
      }))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/telemetry/analytics?range=daily|weekly|monthly&deviceId=all
 * Aggregates real Time-Series metrics, per-device performance, alert frequency, and period comparisons.
 */
router.get('/analytics', requireAuth, async (req, res) => {
  try {
    const { range = 'daily', deviceId = 'all' } = req.query;
    const windowMs = RANGE_MS_MAP[range] || RANGE_MS_MAP.daily;
    const now = new Date();
    const currentStart = new Date(now.getTime() - windowMs);
    const previousStart = new Date(now.getTime() - windowMs * 2);

    const bucketFormat =
      range === 'monthly' || range === 'weekly' ? '%Y-%m-%d' : '%Y-%m-%d %H:00';

    const baseMatch = { timestamp: { $gte: currentStart } };
    const prevMatch = { timestamp: { $gte: previousStart, $lt: currentStart } };
    if (deviceId && deviceId !== 'all' && deviceId !== '*') {
      baseMatch['meta.deviceId'] = deviceId;
      prevMatch['meta.deviceId'] = deviceId;
    }

    const { telemetry, alerts } = getCollections();

    const [trends, devicePerf, currentSummary, previousSummary, alertBuckets] = await Promise.all([
      telemetry
        .aggregate([
          { $match: baseMatch },
          {
            $group: {
              _id: { $dateToString: { format: bucketFormat, date: '$timestamp' } },
              avgTemperature: { $avg: '$metrics.temperature' },
              maxTemperature: { $max: '$metrics.temperature' },
              avgPressure: { $avg: '$metrics.pressure' },
              avgVibration: { $avg: '$metrics.vibration' },
              sampleCount: { $sum: 1 }
            }
          },
          { $sort: { _id: 1 } },
          {
            $project: {
              _id: 0,
              bucket: '$_id',
              avgTemperature: { $round: ['$avgTemperature', 2] },
              maxTemperature: { $round: ['$maxTemperature', 2] },
              avgPressure: { $round: ['$avgPressure', 2] },
              avgVibration: { $round: ['$avgVibration', 2] },
              sampleCount: 1
            }
          }
        ])
        .toArray(),

      telemetry
        .aggregate([
          { $match: { timestamp: { $gte: currentStart } } },
          {
            $group: {
              _id: '$meta.deviceId',
              avgTemperature: { $avg: '$metrics.temperature' },
              avgPressure: { $avg: '$metrics.pressure' },
              avgVibration: { $avg: '$metrics.vibration' },
              avgRpm: { $avg: '$metrics.rpm' },
              avgPower: { $avg: '$metrics.power' },
              sampleCount: { $sum: 1 }
            }
          },
          { $sort: { _id: 1 } },
          {
            $project: {
              _id: 0,
              deviceId: '$_id',
              avgTemperature: { $round: ['$avgTemperature', 2] },
              avgPressure: { $round: ['$avgPressure', 2] },
              avgVibration: { $round: ['$avgVibration', 2] },
              avgRpm: { $round: ['$avgRpm', 0] },
              avgPower: { $round: ['$avgPower', 1] },
              sampleCount: 1
            }
          }
        ])
        .toArray(),

      telemetry
        .aggregate([
          { $match: baseMatch },
          {
            $group: {
              _id: null,
              avgTemperature: { $avg: '$metrics.temperature' },
              avgPressure: { $avg: '$metrics.pressure' },
              avgVibration: { $avg: '$metrics.vibration' },
              sampleCount: { $sum: 1 }
            }
          }
        ])
        .toArray(),

      telemetry
        .aggregate([
          { $match: prevMatch },
          {
            $group: {
              _id: null,
              avgTemperature: { $avg: '$metrics.temperature' },
              avgPressure: { $avg: '$metrics.pressure' },
              avgVibration: { $avg: '$metrics.vibration' },
              sampleCount: { $sum: 1 }
            }
          }
        ])
        .toArray(),

      alerts
        .aggregate([
          {
            $match: {
              createdAt: { $gte: currentStart },
              ...(deviceId && deviceId !== 'all' && deviceId !== '*' ? { deviceId } : {})
            }
          },
          {
            $group: {
              _id: {
                bucket: { $dateToString: { format: bucketFormat, date: '$createdAt' } },
                severity: '$severity'
              },
              count: { $sum: 1 }
            }
          },
          { $sort: { '_id.bucket': 1 } }
        ])
        .toArray()
    ]);

    const alertMap = new Map();
    for (const row of alertBuckets) {
      const key = row._id.bucket;
      if (!alertMap.has(key)) {
        alertMap.set(key, { bucket: key, critical: 0, warning: 0, info: 0, total: 0 });
      }
      const entry = alertMap.get(key);
      const sev = row._id.severity || 'info';
      entry[sev] = (entry[sev] || 0) + row.count;
      entry.total += row.count;
    }

    const curr = currentSummary[0] || {};
    const prev = previousSummary[0] || {};

    res.json({
      range,
      deviceId,
      trends,
      devicePerformance: devicePerf,
      alertFrequency: Array.from(alertMap.values()),
      comparison: {
        current: {
          avgTemperature: curr.avgTemperature ? Number(curr.avgTemperature.toFixed(2)) : null,
          avgPressure: curr.avgPressure ? Number(curr.avgPressure.toFixed(2)) : null,
          avgVibration: curr.avgVibration ? Number(curr.avgVibration.toFixed(2)) : null,
          sampleCount: curr.sampleCount || 0
        },
        previous: {
          avgTemperature: prev.avgTemperature ? Number(prev.avgTemperature.toFixed(2)) : null,
          avgPressure: prev.avgPressure ? Number(prev.avgPressure.toFixed(2)) : null,
          avgVibration: prev.avgVibration ? Number(prev.avgVibration.toFixed(2)) : null,
          sampleCount: prev.sampleCount || 0
        }
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/telemetry/stats
 * Returns live throughput metrics alongside MongoDB Time-Series storage statistics.
 */
router.get('/stats', requireAuth, async (req, res) => {
  try {
    const [storage, ingestion] = await Promise.all([
      getTimeSeriesStats(),
      Promise.resolve(getIngestionMetrics())
    ]);

    res.json({
      ingestion,
      storage,
      runtime: {
        activePipelines: getActivePipelineCount(),
        wsClients: getConnectedClientCount()
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/telemetry/devices
 * Aggregates latest telemetry snapshot and sample counts per device from the Time-Series collection.
 */
router.get('/devices', requireAuth, async (req, res) => {
  try {
    const { telemetry } = getCollections();
    const devices = await telemetry
      .aggregate([
        { $sort: { timestamp: -1 } },
        {
          $group: {
            _id: '$meta.deviceId',
            deviceType: { $first: '$meta.deviceType' },
            location: { $first: '$meta.location' },
            lastSeen: { $first: '$timestamp' },
            latestMetrics: { $first: '$metrics' },
            sampleCount: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            _id: 0,
            deviceId: '$_id',
            deviceType: 1,
            location: 1,
            lastSeen: 1,
            latestMetrics: 1,
            sampleCount: 1
          }
        }
      ])
      .toArray();

    res.json({ count: devices.length, devices });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
