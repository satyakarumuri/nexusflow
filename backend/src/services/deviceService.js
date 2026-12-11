import { getCollections } from '../config/db.js';
import { recordActivity } from './activityService.js';

const ONLINE_THRESHOLD_MS = Number.parseInt(process.env.DEVICE_ONLINE_MS || '15000', 10);

const DEFAULT_DEVICES = [
  {
    deviceId: 'turbine-01',
    name: 'Steam Turbine #01',
    deviceType: 'steam-turbine',
    location: 'Floor A — Power Bay',
    description: 'Primary high-pressure steam turbine monitored for thermal and vibration anomalies.'
  },
  {
    deviceId: 'compressor-02',
    name: 'Air Compressor #02',
    deviceType: 'air-compressor',
    location: 'Floor A — Pneumatic Line',
    description: 'Rotary screw compressor supplying pneumatic actuators across assembly zone A.'
  },
  {
    deviceId: 'cnc-mill-03',
    name: 'CNC Spindle Mill #03',
    deviceType: 'cnc-spindle',
    location: 'Floor B — Machining Cell',
    description: '5-axis CNC machining spindle tracked for RPM stability and spindle bearing heat.'
  },
  {
    deviceId: 'boiler-04',
    name: 'Thermal Boiler #04',
    deviceType: 'thermal-boiler',
    location: 'Floor C — Utility Plant',
    description: 'Industrial steam boiler supplying process heat with high-pressure safety monitoring.'
  }
];

/**
 * Seeds the 4 simulated industrial devices into MongoDB if the devices collection is empty.
 */
export async function initDeviceRegistry() {
  const { devices } = getCollections();
  const count = await devices.countDocuments();
  if (count === 0) {
    const now = new Date();
    await devices.insertMany(
      DEFAULT_DEVICES.map((d) => ({
        ...d,
        createdAt: now,
        updatedAt: now
      }))
    );
  }
}

/**
 * Aggregates real latest telemetry & sample counts per device from the Time-Series collection.
 */
async function getTelemetryStatsByDevice() {
  const { telemetry } = getCollections();
  const rows = await telemetry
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
      }
    ])
    .toArray();

  const map = new Map();
  for (const row of rows) {
    if (row._id) {
      map.set(row._id, row);
    }
  }
  return map;
}

function mergeDeviceWithTelemetry(deviceDoc, telemetryRow) {
  const lastSeen = telemetryRow?.lastSeen ? new Date(telemetryRow.lastSeen) : null;
  const isOnline = Boolean(lastSeen && Date.now() - lastSeen.getTime() <= ONLINE_THRESHOLD_MS);

  return {
    deviceId: deviceDoc.deviceId,
    name: deviceDoc.name || deviceDoc.deviceId,
    deviceType: deviceDoc.deviceType || telemetryRow?.deviceType || 'industrial-sensor',
    location: deviceDoc.location || telemetryRow?.location || 'Unassigned',
    description: deviceDoc.description || '',
    online: isOnline,
    status: isOnline ? 'online' : 'offline',
    lastSeen: lastSeen ? lastSeen.toISOString() : null,
    latestMetrics: telemetryRow?.latestMetrics || null,
    sampleCount: telemetryRow?.sampleCount || 0,
    createdAt: deviceDoc.createdAt,
    updatedAt: deviceDoc.updatedAt
  };
}

/**
 * Lists all registered devices enriched with real-time online status and Time-Series telemetry stats.
 */
export async function listDevices({ search, status, deviceType } = {}) {
  const { devices } = getCollections();
  const [registered, telemetryMap] = await Promise.all([
    devices.find({}).sort({ deviceId: 1 }).toArray(),
    getTelemetryStatsByDevice()
  ]);

  let merged = registered.map((doc) => mergeDeviceWithTelemetry(doc, telemetryMap.get(doc.deviceId)));

  if (status && status !== 'all') {
    merged = merged.filter((d) => d.status === status);
  }
  if (deviceType && deviceType !== 'all') {
    merged = merged.filter((d) => d.deviceType === deviceType);
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    merged = merged.filter(
      (d) =>
        d.deviceId.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.location.toLowerCase().includes(q) ||
        d.deviceType.toLowerCase().includes(q)
    );
  }

  return merged;
}

/**
 * Returns single device details along with recent Time-Series history.
 */
export async function getDeviceDetails(deviceId, historyLimit = 80) {
  const { devices, telemetry } = getCollections();
  const doc = await devices.findOne({ deviceId });
  if (!doc) {
    return null;
  }

  const telemetryMap = await getTelemetryStatsByDevice();
  const history = await telemetry
    .find({ 'meta.deviceId': deviceId })
    .sort({ timestamp: -1 })
    .limit(Math.max(1, Math.min(500, Number(historyLimit) || 80)))
    .toArray();

  history.reverse();

  return {
    device: mergeDeviceWithTelemetry(doc, telemetryMap.get(deviceId)),
    history: history.map((h) => ({
      timestamp: h.timestamp,
      metrics: h.metrics
    }))
  };
}

/**
 * Registers a new device in MongoDB.
 */
export async function createDevice({ deviceId, name, deviceType, location, description = '' }, actor = 'system') {
  const cleanId = String(deviceId || '').trim();
  const cleanName = String(name || cleanId).trim();
  if (!/^[a-zA-Z0-9_-]{2,48}$/.test(cleanId)) {
    const err = new Error('Device ID must be 2-48 alphanumeric, dash, or underscore characters.');
    err.statusCode = 400;
    throw err;
  }

  const { devices } = getCollections();
  const existing = await devices.findOne({ deviceId: cleanId });
  if (existing) {
    const err = new Error(`Device "${cleanId}" is already registered.`);
    err.statusCode = 409;
    throw err;
  }

  const now = new Date();
  const doc = {
    deviceId: cleanId,
    name: cleanName,
    deviceType: String(deviceType || 'industrial-sensor').trim(),
    location: String(location || 'Floor A').trim(),
    description: String(description || '').trim(),
    createdAt: now,
    updatedAt: now
  };

  await devices.insertOne(doc);
  await recordActivity({
    type: 'device.added',
    category: 'device',
    title: `Device registered: ${cleanId}`,
    description: `${doc.name} (${doc.deviceType}) added at ${doc.location}`,
    actor,
    entityId: cleanId
  });

  const telemetryMap = await getTelemetryStatsByDevice();
  return mergeDeviceWithTelemetry(doc, telemetryMap.get(cleanId));
}

/**
 * Updates metadata for an existing device.
 */
export async function updateDevice(deviceId, updates, actor = 'system') {
  const { devices } = getCollections();
  const existing = await devices.findOne({ deviceId });
  if (!existing) {
    return null;
  }

  const next = {
    name: updates.name !== undefined ? String(updates.name).trim() || existing.name : existing.name,
    deviceType:
      updates.deviceType !== undefined
        ? String(updates.deviceType).trim() || existing.deviceType
        : existing.deviceType,
    location:
      updates.location !== undefined
        ? String(updates.location).trim() || existing.location
        : existing.location,
    description:
      updates.description !== undefined ? String(updates.description).trim() : existing.description,
    updatedAt: new Date()
  };

  await devices.updateOne({ deviceId }, { $set: next });
  await recordActivity({
    type: 'device.updated',
    category: 'device',
    title: `Device updated: ${deviceId}`,
    description: `Updated details for ${next.name} (${next.location})`,
    actor,
    entityId: deviceId
  });

  const updated = await devices.findOne({ deviceId });
  const telemetryMap = await getTelemetryStatsByDevice();
  return mergeDeviceWithTelemetry(updated, telemetryMap.get(deviceId));
}

/**
 * Deletes a registered device from MongoDB.
 */
export async function deleteDevice(deviceId, actor = 'system') {
  const { devices } = getCollections();
  const res = await devices.deleteOne({ deviceId });
  if (res.deletedCount === 0) {
    return false;
  }

  await recordActivity({
    type: 'device.deleted',
    category: 'device',
    title: `Device removed: ${deviceId}`,
    description: `Removed device ${deviceId} from registry`,
    actor,
    entityId: deviceId
  });
  return true;
}
