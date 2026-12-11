import { Router } from 'express';
import {
  listDevices,
  getDeviceDetails,
  createDevice,
  updateDevice,
  deleteDevice
} from '../services/deviceService.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const { search, status, deviceType } = req.query;
    const devices = await listDevices({ search, status, deviceType });
    res.json({ count: devices.length, devices });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:deviceId', async (req, res) => {
  try {
    const details = await getDeviceDetails(req.params.deviceId, req.query.limit);
    if (!details) {
      return res.status(404).json({ error: 'Device not found.' });
    }
    res.json(details);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const actor = req.user?.email || 'operator';
    const device = await createDevice(req.body || {}, actor);
    res.status(201).json({ device });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

router.put('/:deviceId', async (req, res) => {
  try {
    const actor = req.user?.email || 'operator';
    const device = await updateDevice(req.params.deviceId, req.body || {}, actor);
    if (!device) {
      return res.status(404).json({ error: 'Device not found.' });
    }
    res.json({ device });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

router.delete('/:deviceId', async (req, res) => {
  try {
    const actor = req.user?.email || 'operator';
    const deleted = await deleteDevice(req.params.deviceId, actor);
    if (!deleted) {
      return res.status(404).json({ error: 'Device not found.' });
    }
    res.json({ deleted: true, deviceId: req.params.deviceId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
