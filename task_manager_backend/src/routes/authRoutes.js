import express from 'express';
import jwt from 'jsonwebtoken';
import { register, registerUser, login, testLogin, testRegister, refresh, logout } from '../controllers/authController.js';
import { verifyToken } from '../middleware/auth.js';
import { requirePermission } from '../middleware/permissions.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validator.js';
import { registerSchema, registerUserSchema, loginSchema, refreshTokenSchema } from '../utils/validationSchemas.js';
import { PERMISSIONS } from '../config/roles.js';
import pool from '../db/index.js';

const router = express.Router();

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new organization and admin user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - organization_name
 *               - username
 *               - email
 *               - password
 *             properties:
 *               organization_name:
 *                 type: string
 *               username:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       201:
 *         description: Successfully created organization and user
 *       400:
 *         description: Validation error or Organization already exists
 */
router.post('/register', validate(registerSchema), register);
/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Log in a user and receive a JWT
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token:
 *                   type: string
 *                 user:
 *                   type: object
 *       400:
 *         description: Invalid credentials
 */
router.post('/login', validate(loginSchema), login);
router.post('/refresh', validate(refreshTokenSchema), refresh);
router.post('/logout', validate(refreshTokenSchema), logout);
router.get('/test-login', testLogin);
router.get('/test-register', testRegister);

router.get('/all-users', async (req, res) => {
    try {
        const result = await pool.query('SELECT email FROM users');
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.get('/me', verifyToken, (req, res) => {
    res.json({
        message: "Protected route working",
        user: req.user
    });
});

router.get('/test-protected', (req, res) => {
    const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiODJiNTdhMDgtYjY4NS00YTNlLWI1MGEtYWIyMTk2Mzg3NGYyIiwib3JnYW5pemF0aW9uX2lkIjoiYTY5MzFlN2ItMGEyZS00YzAwLWI2YTItM2VjMjg5YTkwOTRjIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzc3MDIwNTkwLCJleHAiOjE3NzcxMDY5OTB9.4MMZZov2d91RQpTQied7BEUfif930fbxivMAIp3rsS8";

    try {
        const decoded_token = jwt.verify(token, process.env.JWT_SECRET);
        res.json({
            message: "Protected route working",
            user: decoded_token
        });
    } catch (error) {
        res.status(401).json({ error: "Invalid token" });
    }
});

// Protected: Requires specific CREATE_USER permissions (mapped to Admins in Matrix)
router.post('/users', verifyToken, requireRole('admin'), requirePermission(PERMISSIONS.CREATE_USER), validate(registerUserSchema), registerUser);

router.get('/test-rbac', (req, res) => {
    const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiODJiNTdhMDgtYjY4NS00YTNlLWI1MGEtYWIyMTk2Mzg3NGYyIiwib3JnYW5pemF0aW9uX2lkIjoiYTY5MzFlN2ItMGEyZS00YzAwLWI2YTItM2VjMjg5YTkwOTRjIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzc3MDIwNTkwLCJleHAiOjE3NzcxMDY5OTB9.4MMZZov2d91RQpTQied7BEUfif930fbxivMAIp3rsS8";

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== 'admin') {
            return res.status(403).json({ error: "Access denied" });
        }

        res.json({
            message: "RBAC working",
            user: decoded
        });

    } catch (err) {
        res.status(401).json({ error: "Invalid token" });
    }
});

export default router;
