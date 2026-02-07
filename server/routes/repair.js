const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// 配置文件上传
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('只允许上传图片文件'));
  }
});

// 创建报修单
router.post('/', authenticate, upload.single('image'), (req, res) => {
  const { title, description, category, location, priority } = req.body;
  const userId = req.user.id;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

  if (!title || !description || !category || !location) {
    return res.status(400).json({ error: '标题、描述、类别和位置是必填项' });
  }

  db.run(
    `INSERT INTO repair_orders (user_id, title, description, category, location, image_url, priority, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [userId, title, description, category, location, imageUrl, priority || 'normal'],
    function(err) {
      if (err) {
        return res.status(500).json({ error: '创建报修单失败' });
      }

      res.json({
        message: '报修单创建成功',
        orderId: this.lastID
      });
    }
  );
});

// 获取报修单列表
router.get('/', authenticate, (req, res) => {
  const { status, category, page = 1, limit = 10 } = req.query;
  const userId = req.user.id;
  const role = req.user.role;

  let query = `
    SELECT r.*, u.name as user_name, u.phone as user_phone,
           w.name as worker_name,
           (SELECT COUNT(*) FROM reviews WHERE order_id = r.id) as has_review
    FROM repair_orders r
    LEFT JOIN users u ON r.user_id = u.id
    LEFT JOIN users w ON r.assigned_to = w.id
  `;
  const params = [];

  // 根据角色过滤
  if (role === 'student' || role === 'teacher') {
    query += ' WHERE r.user_id = ?';
    params.push(userId);
  } else if (role === 'worker') {
    query += ' WHERE r.assigned_to = ? OR r.assigned_to IS NULL';
    params.push(userId);
  }

  // 状态过滤
  if (status) {
    query += role === 'student' || role === 'teacher' ? ' AND r.status = ?' : ' AND r.status = ?';
    params.push(status);
  }

  // 类别过滤
  if (category) {
    query += ' AND r.category = ?';
    params.push(category);
  }

  query += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

  db.all(query, params, (err, orders) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }

    // 获取总数
    let countQuery = 'SELECT COUNT(*) as total FROM repair_orders r';
    const countParams = [];

    if (role === 'student' || role === 'teacher') {
      countQuery += ' WHERE r.user_id = ?';
      countParams.push(userId);
    } else if (role === 'worker') {
      countQuery += ' WHERE r.assigned_to = ? OR r.assigned_to IS NULL';
      countParams.push(userId);
    }

    if (status && countParams.length > 0) {
      countQuery += ' AND r.status = ?';
      countParams.push(status);
    } else if (status) {
      countQuery += ' WHERE r.status = ?';
      countParams.push(status);
    }

    db.get(countQuery, countParams, (err, result) => {
      if (err) {
        return res.status(500).json({ error: '查询失败' });
      }

      res.json({
        orders,
        total: result.total,
        page: parseInt(page),
        limit: parseInt(limit)
      });
    });
  });
});

// 获取单个报修单详情
router.get('/:id', authenticate, (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const role = req.user.role;

  db.get(
    `SELECT r.*, u.name as user_name, u.phone as user_phone, u.email as user_email,
            w.name as worker_name, w.phone as worker_phone,
            rev.rating, rev.comment as review_comment
     FROM repair_orders r
     LEFT JOIN users u ON r.user_id = u.id
     LEFT JOIN users w ON r.assigned_to = w.id
     LEFT JOIN reviews rev ON r.id = rev.order_id
     WHERE r.id = ?`,
    [id],
    (err, order) => {
      if (err) {
        return res.status(500).json({ error: '查询失败' });
      }

      if (!order) {
        return res.status(404).json({ error: '报修单不存在' });
      }

      // 权限检查：学生和教职工只能查看自己的报修单
      if ((role === 'student' || role === 'teacher') && order.user_id !== userId) {
        return res.status(403).json({ error: '无权访问此报修单' });
      }

      res.json({ order });
    }
  );
});

// 更新报修单状态（管理员和维修工）
router.patch('/:id/status', authenticate, authorize('admin', 'worker'), (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!['pending', 'processing', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: '无效的状态' });
  }

  const updateFields = ['status = ?', 'updated_at = CURRENT_TIMESTAMP'];
  const params = [status];

  if (status === 'processing' && req.user.role === 'worker') {
    updateFields.push('assigned_to = ?');
    params.push(req.user.id);
  }

  if (status === 'completed') {
    updateFields.push('completed_at = CURRENT_TIMESTAMP');
  }

  params.push(id);

  db.run(
    `UPDATE repair_orders SET ${updateFields.join(', ')} WHERE id = ?`,
    params,
    function(err) {
      if (err) {
        return res.status(500).json({ error: '更新失败' });
      }

      res.json({ message: '状态更新成功' });
    }
  );
});

// 分配维修工（管理员）
router.patch('/:id/assign', authenticate, authorize('admin'), (req, res) => {
  const { id } = req.params;
  const { workerId } = req.body;

  db.run(
    'UPDATE repair_orders SET assigned_to = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [workerId, 'processing', id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: '分配失败' });
      }

      res.json({ message: '分配成功' });
    }
  );
});

// 提交评价
router.post('/:id/review', authenticate, (req, res) => {
  const { id } = req.params;
  const { rating, comment } = req.body;
  const userId = req.user.id;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: '评分必须在1-5之间' });
  }

  // 检查报修单是否存在且属于当前用户
  db.get('SELECT * FROM repair_orders WHERE id = ? AND user_id = ?', [id, userId], (err, order) => {
    if (err) {
      return res.status(500).json({ error: '数据库错误' });
    }

    if (!order) {
      return res.status(404).json({ error: '报修单不存在或无权评价' });
    }

    if (order.status !== 'completed') {
      return res.status(400).json({ error: '只能对已完成的报修单进行评价' });
    }

    // 检查是否已评价
    db.get('SELECT * FROM reviews WHERE order_id = ?', [id], (err, review) => {
      if (err) {
        return res.status(500).json({ error: '数据库错误' });
      }

      if (review) {
        return res.status(400).json({ error: '该报修单已评价' });
      }

      db.run(
        'INSERT INTO reviews (order_id, rating, comment) VALUES (?, ?, ?)',
        [id, rating, comment || null],
        function(err) {
          if (err) {
            return res.status(500).json({ error: '评价失败' });
          }

          res.json({ message: '评价成功' });
        }
      );
    });
  });
});

module.exports = router;
