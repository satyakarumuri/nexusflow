import { Router } from 'express';
import { listActivities } from '../services/activityService.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const { category, search, limit = '100' } = req.query;
    const activities = await listActivities({ category, search, limit });
    res.json({ count: activities.length, activities });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
