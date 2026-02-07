const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// 注册
router.post('/register', async (req, res) => {
  try {
    const { username, password, name, role, phone, email, department } = req.body;

    if (!username || !password || !name) {
      return res.status(400).json({ error: '用户名、密码和姓名是必填项' });
    }

    // 检查用户名是否已存在
    db.get('SELECT id FROM users WHERE username = ?', [username], async (err, user) => {
      if (err) {
        return res.status(500).json({ error: '数据库错误' });
      }

      if (user) {
        return res.status(400).json({ error: '用户名已存在' });
      }

      // 加密密码
      const hashedPassword = await bcrypt.hash(password, 10);

      // 插入用户
      db.run(
        'INSERT INTO users (username, password, name, role, phone, email, department) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [username, hashedPassword, name, role || 'student', phone || null, email || null, department || null],
        function(err) {
          if (err) {
            return res.status(500).json({ error: '注册失败' });
          }

          const token = jwt.sign(
            { id: this.lastID, username, role: role || 'student' },
            JWT_SECRET,
            { expiresIn: '7d' }
          );

          res.json({
            message: '注册成功',
            token,
            user: {
              id: this.lastID,
              username,
              name,
              role: role || 'student'
            }
          });
        }
      );
    });
  } catch (error) {
    res.status(500).json({ error: '服务器错误' });
  }
});

// 登录
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码是必填项' });
  }

  db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
    if (err) {
      return res.status(500).json({ error: '数据库错误' });
    }

    if (!user) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: '登录成功',
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        phone: user.phone,
        email: user.email,
        department: user.department
      }
    });
  });
});

// 获取当前用户信息
router.get('/me', require('../middleware/auth').authenticate, (req, res) => {
  db.get('SELECT id, username, name, role, phone, email, department, created_at FROM users WHERE id = ?',
    [req.user.id],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: '数据库错误' });
      }

      if (!user) {
        return res.status(404).json({ error: '用户不存在' });
      }

      res.json({ user });
    }
  );
});

module.exports = router;
