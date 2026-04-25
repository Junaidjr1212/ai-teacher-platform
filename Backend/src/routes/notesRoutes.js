import { Router } from 'express';
import {
  getAllNotes,
  getNotesBySubject,
  createNote,
  updateNote,
  deleteNote,
  generateAINotes,
  updateProgress
} from '../controllers/notesController.js';
import { authenticate } from '../middleware/auth.js';
import { validate, validateParams, schemas } from '../middleware/validation.js';

const router = Router();

router.use(authenticate);

router.get('/', getAllNotes);
router.get('/subject/:subjectId', validateParams(schemas.uuidParam), getNotesBySubject);
router.post('/', validate(schemas.createNote), createNote);
router.put('/:id', validateParams(schemas.uuidParam), updateNote);
router.delete('/:id', validateParams(schemas.uuidParam), deleteNote);
router.post('/:id/generate-ai', validateParams(schemas.uuidParam), generateAINotes);
router.put('/:id/progress', validateParams(schemas.uuidParam), updateProgress);

export default router;
