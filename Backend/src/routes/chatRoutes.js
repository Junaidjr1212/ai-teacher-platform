import { Router } from 'express';
import {
  sendMessage,
  getSessions,
  getSession,
  deleteSession,
  processVoice
} from '../controllers/chatController.js';
import { authenticate } from '../middleware/auth.js';
import { validate, validateParams, schemas } from '../middleware/validation.js';

const router = Router();

router.use(authenticate);

router.post('/message', validate(schemas.sendMessage), sendMessage);
router.get('/sessions', getSessions);
router.get('/sessions/:id', validateParams(schemas.uuidParam), getSession);
router.delete('/sessions/:id', validateParams(schemas.uuidParam), deleteSession);
router.post('/voice', processVoice);

export default router;
