import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { swaggerDocs } from './config/swagger.js';
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { env } from './config/env.js';
import pool from './db/index.js';

const app = express();

// 0. LOGGING & SECURITY
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

app.use(cors({
    origin: true,
    credentials: true
}));

app.use(helmet({
    contentSecurityPolicy: false
}));

// 2. RATE LIMITING (Global Standard)
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100,
    message: {
        success: false,
        message: "Too many requests, please try again later"
    }
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: {
        success: false,
        message: "Too many login attempts, please try again later"
    }
});

app.use(limiter);

// 3. BODY PARSER
app.use(express.json());

// 4. PRODUCTION FEATURES (Health Check)
app.get('/health', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        res.json({
            status: "OK",
            uptime: process.uptime(),
            database: "connected",
            timestamp: new Date().toISOString()
        });
    } catch (err) {
        res.status(503).json({
            status: "Error",
            database: "disconnected",
            error: err.message
        });
    }
});

// 5. ROUTES
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api', taskRoutes);

// 6. SWAGGER DOCS
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// 7. GLOBAL ERROR HANDLER
app.use(errorHandler);

const PORT = env.PORT;
app.listen(PORT, () => {
    console.log(`🚀 Server running in ${env.NODE_ENV} mode on port ${PORT}`);
});
