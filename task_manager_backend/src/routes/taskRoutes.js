import express from 'express';
import jwt from 'jsonwebtoken';
import pool from '../db/index.js';
import { verifyToken } from '../middleware/auth.js';
import { validate } from '../middleware/validator.js';
import { createTaskSchema, getTasksQuerySchema } from '../validations/taskValidation.js';
import { createTask, getTasks, updateTask, deleteTask } from '../controllers/taskController.js';

const router = express.Router();

console.log("taskRoutes loaded");

// REAL APIs
/**
 * @swagger
 * /api/tasks:
 *   post:
 *     summary: Create a new task
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Task created successfully
 *       401:
 *         description: Unauthorized
 */
router.post('/tasks', verifyToken, validate(createTaskSchema), createTask);
/**
 * @swagger
 * /api/tasks:
 *   get:
 *     summary: Fetch all tasks
 *     description: Admins receive all organization tasks; members receive only tasks they created.
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: A list of tasks
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *       401:
 *         description: Unauthorized
 */
router.get('/tasks', verifyToken, validate(getTasksQuerySchema), getTasks);
router.put('/tasks/:id', verifyToken, updateTask);
router.delete('/tasks/:id', verifyToken, deleteTask);

// TEST: GET TASKS
router.get('/test-real-tasks', async (req, res) => {
  const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiODJiNTdhMDgtYjY4NS00YTNlLWI1MGEtYWIyMTk2Mzg3NGYyIiwib3JnYW5pemF0aW9uX2lkIjoiYTY5MzFlN2ItMGEyZS00YzAwLWI2YTItM2VjMjg5YTkwOTRjIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzc3MDIwNTkwLCJleHAiOjE3NzcxMDY5OTB9.4MMZZov2d91RQpTQied7BEUfif930fbxivMAIp3rsS8";

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const result = await pool.query(
      'SELECT * FROM tasks WHERE organization_id = $1 ORDER BY created_at DESC',
      [decoded.organization_id]
    );

    res.json(result.rows);

  } catch (err) {
    res.status(401).json({ error: "Invalid token" });
  }
});

// TEST: CREATE TASK
router.get('/test-create-task', async (req, res) => {
  const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiODJiNTdhMDgtYjY4NS00YTNlLWI1MGEtYWIyMTk2Mzg3NGYyIiwib3JnYW5pemF0aW9uX2lkIjoiYTY5MzFlN2ItMGEyZS00YzAwLWI2YTItM2VjMjg5YTkwOTRjIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzc3MDIwNTkwLCJleHAiOjE3NzcxMDY5OTB9.4MMZZov2d91RQpTQied7BEUfif930fbxivMAIp3rsS8";

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    await pool.query(
      `INSERT INTO tasks (title, description, organization_id, created_by)
       VALUES ($1, $2, $3, $4)`,
      ["Auto Task", "Created from master prompt", decoded.organization_id, decoded.user_id]
    );

    res.json({ message: "Task created" });

  } catch (err) {
    res.status(401).json({ error: "Invalid token" });
  }
});

// TEST: DELETE TASK
router.get('/test-delete-task', async (req, res) => {
  const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiODJiNTdhMDgtYjY4NS00YTNlLWI1MGEtYWIyMTk2Mzg3NGYyIiwib3JnYW5pemF0aW9uX2lkIjoiYTY5MzFlN2ItMGEyZS00YzAwLWI2YTItM2VjMjg5YTkwOTRjIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzc3MDIwNTkwLCJleHAiOjE3NzcxMDY5OTB9.4MMZZov2d91RQpTQied7BEUfif930fbxivMAIp3rsS8";

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const find = await pool.query(
      `SELECT id FROM tasks WHERE organization_id = $1 LIMIT 1`,
      [decoded.organization_id]
    );

    if (find.rows.length === 0) {
      return res.json({ message: "No tasks to delete" });
    }

    const taskId = find.rows[0].id;

    await pool.query(
      `DELETE FROM tasks WHERE id = $1 AND organization_id = $2`,
      [taskId, decoded.organization_id]
    );

    res.json({ message: "Task deleted", taskId });

  } catch (err) {
    res.status(401).json({ error: "Invalid token" });
  }
});

export default router;
