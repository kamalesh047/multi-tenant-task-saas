import pool from '../db/index.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { generateAccessToken, generateRefreshToken, saveRefreshToken, verifyRefreshTokenInDb, revokeRefreshToken } from '../services/tokenService.js';

// 1. Register organization + first admin user implementation
export const register = async (req, res, next) => {
    const { name, email, password, organization_name } = req.body;

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // 1. Create a new organization
        const orgResult = await client.query(
            'INSERT INTO organizations (name) VALUES ($1) RETURNING id',
            [organization_name]
        );
        const organizationId = orgResult.rows[0].id;

        // 2. Hash password using bcrypt
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // 3. Create a user linked to that organization with role = "admin"
        await client.query(
            `INSERT INTO users (organization_id, name, email, password_hash, role) 
             VALUES ($1, $2, $3, $4, 'admin') RETURNING id`,
            [organizationId, name, email, passwordHash]
        );

        await client.query('COMMIT');

        // 4. Return exact required JSON
        res.status(201).json({
            message: 'User registered successfully'
        });
    } catch (error) {
        await client.query('ROLLBACK');

        // Handle unique constraint violations
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Email already in use' });
        }
        next(error);
    } finally {
        client.release();
    }
};

// 2. Register additional users under organization (admin only)
export const registerUser = async (req, res, next) => {
    const { email, password, role } = req.body;
    const { organization_id } = req.user; // Strictly grabbed from authenticated admin token

    try {
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // organization_id is forcefully set to the admin's organization_id. No cross-tenant creation.
        const userResult = await pool.query(
            `INSERT INTO users (organization_id, email, password_hash, role) 
             VALUES ($1, $2, $3, $4) RETURNING id, email, role, organization_id`,
            [organization_id, email, passwordHash, role]
        );

        res.status(201).json({
            message: 'User registered successfully inside tenant',
            user: userResult.rows[0]
        });
    } catch (error) {
        // Handle unique constraint violations
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Email already in use' });
        }
        next(error);
    }
};

// 3. Login
export const login = async (req, res, next) => {
    const { email, password } = req.body;

    try {
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        // Save refresh token to DB
        await saveRefreshToken(user.id, refreshToken);

        res.json({ accessToken, refreshToken });
    } catch (error) {
        next(error);
    }
};

// 4. Test Login (Browser testing only)
export const testLogin = async (req, res, next) => {
    const email = "test@test.com";
    const password = "12345678";

    try {
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({ error: 'Test Login Failed: User not found' });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ error: 'Test Login Failed: Incorrect password' });
        }

        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        await saveRefreshToken(user.id, refreshToken);

        res.json({ accessToken, refreshToken });
    } catch (error) {
        next(error);
    }
};

// 5. Test Register (Browser testing only)
export const testRegister = async (req, res, next) => {
    const name = "Test User";
    const email = "test@test.com";
    const password = "12345678";
    const organization_name = "Test Org";

    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // 1. Create organization
        const orgResult = await client.query(
            'INSERT INTO organizations (name) VALUES ($1) RETURNING id',
            [organization_name]
        );
        const organizationId = orgResult.rows[0].id;
        
        // 2. Hash password
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);
        
        // 3. Create user
        await client.query(
            `INSERT INTO users (organization_id, name, email, password_hash, role) 
             VALUES ($1, $2, $3, $4, 'admin')`,
            [organizationId, name, email, passwordHash]
        );
        
        await client.query('COMMIT');
        
        res.json({ message: 'Test user created' });
    } catch (error) {
        await client.query('ROLLBACK');
        
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Email already in use' });
        }
        next(error);
    } finally {
        client.release();
    }
};

// 6. Refresh Token
export const refresh = async (req, res, next) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(400).json({ error: 'Refresh token is required' });
    }

    try {
        // 1. Verify token exists in DB and is not expired
        const tokenData = await verifyRefreshTokenInDb(refreshToken);
        if (!tokenData) {
            return res.status(401).json({ error: 'Invalid or expired refresh token' });
        }

        // 2. Verify JWT signature
        const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
        const decoded = jwt.verify(refreshToken, secret);

        // 3. Get user details for new access token
        const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [decoded.user_id]);
        const user = userResult.rows[0];

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // 4. Generate new pair
        const newAccessToken = generateAccessToken(user);
        const newRefreshToken = generateRefreshToken(user);

        // 5. Rotate tokens: Delete old, save new
        await revokeRefreshToken(refreshToken);
        await saveRefreshToken(user.id, newRefreshToken);

        res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });

    } catch (err) {
        // If JWT verify fails
        if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Invalid or expired refresh token' });
        }
        next(err);
    }
};

// 7. Logout
export const logout = async (req, res, next) => {
    const { refreshToken } = req.body;

    try {
        if (refreshToken) {
            await revokeRefreshToken(refreshToken);
        }
        res.json({ message: 'Logged out successfully' });
    } catch (error) {
        next(error);
    }
};
