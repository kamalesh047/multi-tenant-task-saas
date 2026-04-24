import pool from '../db/index.js';
import { insertAuditLog } from '../services/auditLogService.js';
import { getTaskScopeSql } from '../utils/rbacPolicy.js';
import { PERMISSIONS } from '../config/roles.js';

import { asyncHandler } from '../utils/asyncHandler.js';

// CREATE TASK
export const createTask = asyncHandler(async (req, res) => {
  const { title, description } = req.body;
  const { user_id, organization_id } = req.user;

  await pool.query(
    `INSERT INTO tasks (title, description, organization_id, created_by)
     VALUES ($1, $2, $3, $4)`,
    [title, description, organization_id, user_id]
  );

  res.status(201).json({
    success: true,
    message: "Task created successfully"
  });
});

// GET TASKS
export const getTasks = asyncHandler(async (req, res) => {
  // 1. Extract query params & Defaults
  const { page = "1", limit = "10", status, sortBy = "created_at", order = "desc", cursor } = req.query || {};

  // 2. Convert to numbers safely
  const pageNum = Math.max(parseInt(page), 1);
  const limitNum = Math.min(parseInt(limit), 50);
  const offset = (pageNum - 1) * limitNum;

  // 3. Extract user context
  const { organization_id, user_id, role } = req.user;

  // 4. Base Query (Excluding soft-deleted tasks)
  let query = "SELECT * FROM tasks WHERE organization_id = $1 AND deleted_at IS NULL";
  let countQuery = "SELECT COUNT(*) FROM tasks WHERE organization_id = $1 AND deleted_at IS NULL";
  
  let values = [organization_id];
  let countValues = [organization_id];
  let index = 2;

  // 5. RBAC Filtering
  if (role === "member") {
    const rbacFilter = ` AND created_by = $${index}`;
    query += rbacFilter;
    countQuery += rbacFilter;
    values.push(user_id);
    countValues.push(user_id);
    index++;
  }

  // 6. Data Filtering
  if (status) {
    const statusFilter = ` AND status = $${index}`;
    query += statusFilter;
    countQuery += statusFilter;
    values.push(status);
    countValues.push(status);
    index++;
  }

  // 7. Cursor Pagination (Speed optimization for large datasets)
  if (cursor) {
    // Current assumption: cursor is a timestamp for created_at
    const cursorFilter = ` AND created_at < $${index}`;
    query += cursorFilter;
    // Note: count query usually doesn't need cursor filter as it counts total matches
    values.push(new Date(cursor));
    index++;
  }

  // 8. Sorting
  const allowedSortFields = ["created_at", "title"];
  const allowedOrder = ["asc", "desc"];
  const finalSortBy = allowedSortFields.includes(sortBy) ? sortBy : "created_at";
  const finalOrder = allowedOrder.includes(order) ? order : "desc";
  query += ` ORDER BY ${finalSortBy} ${finalOrder}`;

  // 9. Final Pagination Limit/Offset (Skipped if using exclusively cursor in some architectures)
  query += ` LIMIT $${index} OFFSET $${index + 1}`;
  values.push(limitNum, offset);

  // 10. Execute
  const tasks = await pool.query(query, values);
  const totalResult = await pool.query(countQuery, countValues);
  const total = parseInt(totalResult.rows[0].count);

  return res.json({
    success: true,
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
    nextCursor: tasks.rows.length > 0 ? tasks.rows[tasks.rows.length - 1].created_at : null,
    data: tasks.rows
  });
});


// UPDATE TASK
export const updateTask = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { title, description } = req.body;
    const { organization_id, user_id, role } = req.user;

    let query;
    let values;

    if (role === 'admin') {
      query = `
        UPDATE tasks
        SET title = $1, description = $2, updated_at = NOW()
        WHERE id = $3 AND organization_id = $4 AND deleted_at IS NULL
        RETURNING *
      `;
      values = [title, description, id, organization_id];
    } else {
      query = `
        UPDATE tasks
        SET title = $1, description = $2, updated_at = NOW()
        WHERE id = $3 AND organization_id = $4 AND created_by = $5 AND deleted_at IS NULL
        RETURNING *
      `;
      values = [title, description, id, organization_id, user_id];
    }

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Task not found or access denied" });
    }

    res.json({ success: true, message: "Task updated successfully", task: result.rows[0] });
});

// DELETE TASK (Soft Delete)
export const deleteTask = asyncHandler(async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { organization_id, user_id, role } = req.user;

    await client.query('BEGIN');

    const taskRes = await client.query(
      `SELECT * FROM tasks WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL`,
      [id, organization_id]
    );

    if (taskRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: "Task not found" });
    }

    const task = taskRes.rows[0];

    if (role !== 'admin' && task.created_by !== user_id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: "Access denied" });
    }

    // SOFT DELETE
    await client.query(
      `UPDATE tasks SET deleted_at = NOW() WHERE id = $1 AND organization_id = $2`,
      [id, organization_id]
    );

    await client.query(
      `INSERT INTO task_logs (task_id, action, user_id, organization_id)
       VALUES ($1, $2, $3, $4)`,
      [id, 'SOFT_DELETE', user_id, organization_id]
    );

    await client.query('COMMIT');
    res.json({ success: true, message: "Task deleted (soft-delete) successfully" });

  } catch (error) {
    await client.query('ROLLBACK');
    throw error; // Let asyncHandler handle it
  } finally {
    client.release();
  }
});
