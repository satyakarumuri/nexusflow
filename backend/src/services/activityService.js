import { v4 as uuidv4 } from 'uuid';
import { getCollections } from '../config/db.js';
import { broadcast } from '../ws/wsServer.js';

/**
 * Persists an audit activity entry to MongoDB and broadcasts it to connected clients.
 */
export async function recordActivity({
  type,
  category = 'system',
  title,
  description = '',
  actor = 'system',
  entityId = null,
  metadata = {}
}) {
  const doc = {
    activityId: uuidv4(),
    type,
    category,
    title,
    description,
    actor,
    entityId,
    metadata,
    createdAt: new Date()
  };

  try {
    const { activities } = getCollections();
    await activities.insertOne(doc);
  } catch (err) {
    console.error('[activityService] Failed to persist activity:', err.message);
  }

  broadcast('activity', doc);
  return doc;
}

/**
 * Queries activity audit logs with optional category and text search filters.
 */
export async function listActivities({ category, search, limit = 100 } = {}) {
  const { activities } = getCollections();
  const query = {};

  if (category && category !== 'all') {
    query.category = category;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ title: regex }, { description: regex }, { actor: regex }, { type: regex }];
  }

  const parsedLimit = Math.max(1, Math.min(500, Number.parseInt(limit, 10) || 100));
  return activities.find(query).sort({ createdAt: -1 }).limit(parsedLimit).toArray();
}
