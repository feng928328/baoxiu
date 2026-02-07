# 高校保修系统

一个完整的高校报修管理系统，支持学生、教职工、维修工和管理员多种角色。

## 功能特性

- ✅ 用户认证（注册/登录）
- ✅ 多角色权限管理（学生、教职工、维修工、管理员）
- ✅ 报修单提交（支持图片上传）
- ✅ 报修单状态跟踪（待处理、处理中、已完成、已取消）
- ✅ 维修工分配和管理
- ✅ 评价反馈系统
- ✅ 管理后台（统计、用户管理）
- ✅ 响应式设计

## 技术栈

### 后端
- Node.js + Express
- SQLite 数据库
- JWT 认证
- Multer 文件上传

### 前端
- React + Vite
- Ant Design UI 组件库
- React Router 路由
- Axios HTTP 客户端

## 快速开始

### 1. 安装依赖

```bash
# 安装后端依赖
npm install

# 安装前端依赖
cd client
npm install
cd ..
```

或者使用一键安装：

```bash
npm run install-all
```

### 2. 启动开发服务器

```bash
# 同时启动前后端
npm run dev

# 或者分别启动
npm run server  # 后端 (http://localhost:3001)
npm run client  # 前端 (http://localhost:3000)
```

### 3. 默认账号

- **管理员**: `admin` / `admin123`
- **维修工**: `worker` / `worker123`

## 项目结构

```
.
├── server/              # 后端代码
│   ├── index.js        # 服务器入口
│   ├── database.js     # 数据库配置
│   ├── middleware/     # 中间件
│   │   └── auth.js    # 认证中间件
│   └── routes/         # 路由
│       ├── auth.js    # 认证路由
│       ├── repair.js  # 报修路由
│       ├── user.js    # 用户路由
│       └── admin.js   # 管理路由
├── client/             # 前端代码
│   ├── src/
│   │   ├── pages/     # 页面组件
│   │   ├── components/# 通用组件
│   │   └── context/   # Context API
│   └── package.json
└── package.json
```

## API 接口

### 认证
- `POST /api/auth/register` - 注册
- `POST /api/auth/login` - 登录
- `GET /api/auth/me` - 获取当前用户信息

### 报修
- `POST /api/repair` - 创建报修单
- `GET /api/repair` - 获取报修单列表
- `GET /api/repair/:id` - 获取报修单详情
- `PATCH /api/repair/:id/status` - 更新状态
- `POST /api/repair/:id/review` - 提交评价

### 用户
- `PUT /api/user/profile` - 更新个人信息
- `PUT /api/user/password` - 修改密码

### 管理
- `GET /api/admin/stats` - 获取统计信息
- `GET /api/admin/users` - 获取用户列表
- `POST /api/admin/users` - 创建用户
- `DELETE /api/admin/users/:id` - 删除用户

## 角色说明

- **学生/教职工**: 可以提交报修、查看自己的报修单、评价已完成的报修
- **维修工**: 可以查看分配给自己的报修单、更新状态、标记完成
- **管理员**: 拥有所有权限，可以管理用户、分配维修工、查看统计

## 开发说明

数据库文件 `database.sqlite` 会在首次运行时自动创建。

上传的图片保存在 `server/uploads/` 目录下。

## License

MIT
