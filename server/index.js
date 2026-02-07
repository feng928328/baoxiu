const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// 初始化数据库（必须在路由之前）
require('./database');

const authRoutes = require('./routes/auth');
const repairRoutes = require('./routes/repair');
const userRoutes = require('./routes/user');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3001;

// 跨域：生产环境请设置 FRONTEND_URL（多个用逗号分隔）
const frontendUrls = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(',').map(s => s.trim())
  : [];
const corsOrigins = ['http://localhost:3000', 'http://localhost:5173', ...frontendUrls];
app.use(cors({ origin: corsOrigins.length ? corsOrigins : true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 路由
app.use('/api/auth', authRoutes);
app.use('/api/repair', repairRoutes);
app.use('/api/user', userRoutes);
app.use('/api/admin', adminRoutes);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '高校保修系统运行正常' });
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
