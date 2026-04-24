import jwt from 'jsonwebtoken';
import pool from '../db/index.js';

const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

/**
 * Generate Access Token
 */
export const generateAccessToken = (user) => {
    const payload = {
        user_id: user.id,
        organization_id: user.organization_id,
        role: user.role
    };
    return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
};

/**
 * Generate Refresh Token
 */
export const generateRefreshToken = (user) => {
    const payload = {
        user_id: user.id
    };
    // Use a different secret if available, otherwise fallback
    const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
    return jwt.sign(payload, secret, { expiresIn: REFRESH_TOKEN_EXPIRY });
};

/**
 * Save Refresh Token to Database
 */
export const saveRefreshToken = async (userId, token) => {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now

    await pool.query(
        'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
        [userId, token, expiresAt]
    );
};

/**
 * Revoke/Delete Refresh Token from Database
 */
export const revokeRefreshToken = async (token) => {
    await pool.query('DELETE FROM refresh_tokens WHERE token = $1', [token]);
};

/**
 * Verify Refresh Token in Database
 */
export const verifyRefreshTokenInDb = async (token) => {
    const result = await pool.query(
        'SELECT * FROM refresh_tokens WHERE token = $1 AND expires_at > NOW()',
        [token]
    );
    return result.rows[0];
};
