const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// 更新个人信息
router.put('/profile', authenticate, async (req, res) => {
  const { name, phone, email, department } = req.body;
  const userId = req.user.id;

  db.run(
    'UPDATE users SET name = ?, phone = ?, email = ?, department = ? WHERE id = ?',
    [name, phone, email, department, userId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: '更新失败' });
      }

      res.json({ message: '个人信息更新成功' });
    }
  );
});

// 修改密码
router.put('/password', authenticate, async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const userId = req.user.id;

  if (!oldPassword || !newPassword) {
    return res.status(400).json({ error: '旧密码和新密码是必填项' });
  }

  db.get('SELECT password FROM users WHERE id = ?', [userId], async (err, user) => {
    if (err) {
      return res.status(500).json({ error: '数据库错误' });
    }

    const isValidPassword = await bcrypt.compare(oldPassword, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: '旧密码错误' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    db.run('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, userId], function(err) {
      if (err) {
        return res.status(500).json({ error: '密码修改失败' });
      }

      res.json({ message: '密码修改成功' });
    });
  });
});

module.exports = router;
