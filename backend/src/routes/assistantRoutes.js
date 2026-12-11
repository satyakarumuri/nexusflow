import { Router } from 'express';
import { askAssistant } from '../services/assistantService.js';

const router = Router();

router.post('/chat', async (req, res) => {
  try {
    const { message, history } = req.body || {};
    const result = await askAssistant({
      message,
      history,
      user: req.user
    });
    res.json(result);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

export default router;
