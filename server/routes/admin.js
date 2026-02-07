const express = require('express');
const db = require('../database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// 所有管理员路由都需要认证和admin权限
router.use(authenticate);
router.use(authorize('admin'));

// 获取统计信息
router.get('/stats', (req, res) => {
  const stats = {};

  // 总报修单数
  db.get('SELECT COUNT(*) as total FROM repair_orders', [], (err, result) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }
    stats.total = result.total;

    // 各状态统计
    db.all(
      'SELECT status, COUNT(*) as count FROM repair_orders GROUP BY status',
      [],
      (err, statusStats) => {
        if (err) {
          return res.status(500).json({ error: '查询失败' });
        }
        stats.statusStats = statusStats;

        // 各类别统计
        db.all(
          'SELECT category, COUNT(*) as count FROM repair_orders GROUP BY category',
          [],
          (err, categoryStats) => {
            if (err) {
              return res.status(500).json({ error: '查询失败' });
            }
            stats.categoryStats = categoryStats;

            // 平均评分
            db.get('SELECT AVG(rating) as avgRating FROM reviews', [], (err, ratingResult) => {
              if (err) {
                return res.status(500).json({ error: '查询失败' });
              }
              stats.avgRating = ratingResult.avgRating || 0;

              res.json({ stats });
            });
          }
        );
      }
    );
  });
});

// 获取所有用户列表
router.get('/users', (req, res) => {
  const { role, page = 1, limit = 10 } = req.query;

  let query = 'SELECT id, username, name, role, phone, email, department, created_at FROM users';
  const params = [];

  if (role) {
    query += ' WHERE role = ?';
    params.push(role);
  }

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

  db.all(query, params, (err, users) => {
    if (err) {
      return res.status(500).json({ error: '查询失败' });
    }

    db.get('SELECT COUNT(*) as total FROM users' + (role ? ' WHERE role = ?' : ''), 
      role ? [role] : [], (err, result) => {
      if (err) {
        return res.status(500).json({ error: '查询失败' });
      }

      res.json({
        users,
        total: result.total,
        page: parseInt(page),
        limit: parseInt(limit)
      });
    });
  });
});

// 获取所有维修工
router.get('/workers', (req, res) => {
  db.all(
    'SELECT id, username, name, phone, email FROM users WHERE role = ?',
    ['worker'],
    (err, workers) => {
      if (err) {
        return res.status(500).json({ error: '查询失败' });
      }

      res.json({ workers });
    }
  );
});

// 创建用户（管理员）
router.post('/users', async (req, res) => {
  const { username, password, name, role, phone, email, department } = req.body;

  if (!username || !password || !name || !role) {
    return res.status(400).json({ error: '用户名、密码、姓名和角色是必填项' });
  }

  const bcrypt = require('bcryptjs');
  const hashedPassword = await bcrypt.hash(password, 10);

  db.run(
    'INSERT INTO users (username, password, name, role, phone, email, department) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [username, hashedPassword, name, role, phone || null, email || null, department || null],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(400).json({ error: '用户名已存在' });
        }
        return res.status(500).json({ error: '创建用户失败' });
      }

      res.json({
        message: '用户创建成功',
        userId: this.lastID
      });
    }
  );
});

// 删除用户
router.delete('/users/:id', (req, res) => {
  const { id } = req.params;

  if (parseInt(id) === req.user.id) {
    return res.status(400).json({ error: '不能删除自己的账户' });
  }

  db.run('DELETE FROM users WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ error: '删除失败' });
    }

    res.json({ message: '用户删除成功' });
  });
});

module.exports = router;
