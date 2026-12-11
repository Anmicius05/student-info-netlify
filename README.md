# 学生信息管理系统（HTML + Netlify + Neon 版）

按需求文档实现：**纯前端 HTML/CSS/JavaScript + Netlify Functions（云函数）+ Neon（PostgreSQL）云数据库**。因 Vercel 无法访问，部署平台改为 Netlify，其余技术栈与功能不变，数据库仍用 Neon。

> 已有两个平行版本，功能一致，只是部署平台不同：
> - `StudentInfoWebVercel/` —— Vercel 版
> - `StudentInfoWebNetlify/` —— **本目录，Netlify 版（当前使用）**

## 一、功能对照需求

| 需求 | 实现情况 |
|---|---|
| 学生信息增删改查（针对学生信息，不是注册用户） | ✅ 管理员端完整 CRUD + 分页 + 学号/姓名/班级/专业模糊查询 |
| 学生注册登录、管理员用户名密码登录 | ✅ 登录页双 Tab；学生注册自动建账号和学生档案（事务保证） |
| 学生登录后查看本人信息 | ✅ 学生端 `/student.html` 只读展示本人档案 |
| 密码加密存储 | ✅ bcrypt（cost=10），数据库不存明文 |
| 中文不乱码 | ✅ 全链路 UTF-8 |
| 人性化界面 | ✅ 移动优先响应式布局、表单校验、Toast 提示、弹窗表单、删除确认 |
| 部署平台 + NeoN + `DATABASE_URL` | ✅ Netlify Functions 用 `pg` + SSL 读环境变量 `DATABASE_URL` 连接 |
| 预置管理员 `admin / admin` | ✅ `database/schema.sql` 中已初始化 |
| 预置学生 `stu001 / 123456` | ✅ 关联学号 20240001（张伟），可登录查看本人信息 |

## 二、目录结构

```
StudentInfoWebNetlify/
├── netlify.toml                # Netlify 配置：publish=public, functions=netlify/functions, /api 重写规则
├── netlify/functions/          # 云函数（"后端"）
│   ├── _adapter.js             # Netlify(event,context) <-> (req,res) 适配层
│   ├── _lib/                   # db / http / validate 公共模块
│   ├── auth-login.js           # 登录
│   ├── auth-register.js        # 学生注册
│   ├── auth-logout.js          # 退出
│   ├── auth-me.js              # 当前用户
│   ├── students-list.js        # GET 分页查询 / POST 新增
│   ├── students-detail.js      # GET 详情 / PUT 修改 / DELETE 删除（id 由重定向注入 ?id=）
│   ├── students-mine.js        # 学生查看本人信息
│   └── setup.js                # 可选：带口令的一键建表
├── public/                     # 静态前端（Netlify publish 目录）
│   ├── index.html              # 登录 + 注册
│   ├── admin.html              # 管理员：学生信息管理
│   ├── student.html            # 学生：我的信息
│   ├── css/style.css
│   └── js/common.js
├── database/schema.sql         # Neon 建表 + 初始数据
├── .env.example                # 本地环境变量模板
└── package.json
```

## 三、和 Vercel 版的关键差异

| 项 | Vercel 版 | Netlify 版 |
|---|---|---|
| 函数目录 | `api/` | `netlify/functions/` |
| 函数签名 | `(req, res)`，末尾 `res.end()` | `(event, context)`，`return {statusCode, headers, body}` |
| 路径参数 | 文件名 `[id].js` 自动解析 | 通过 `netlify.toml` 重定向 `?id=:id` 注入 |
| `/api/*` 路由 | 文件系统自动映射 | `netlify.toml` 里 8 条 redirect 规则重写 |
| 前端代码 | 完全一样 | **完全一样**（靠重定向兼容，零改动） |

适配层 `netlify/functions/_adapter.js` 负责把 Netlify 的 `event` 转成业务函数熟悉的 `req`/`res`，因此业务代码与 Vercel 版几乎逐行一致，便于维护。

## 四、安全与编码

- **认证**：bcrypt 校验 → JWT（24h）→ `HttpOnly; SameSite=Lax` Cookie，生产环境加 `Secure`；前端 `fetch` 同源携带 Cookie。
- **数据库**：`pg` 参数化查询（`$1/$2`）防注入；注册走事务。
- **XSS**：前端 `App.esc()` 转义输出。
- **鉴权**：云函数按角色（ADMIN/STUDENT）校验，权限隔离。
- **编码**：HTML/响应/数据库全 UTF-8，中文不乱码。

## 五、接口一览（前端调用路径不变）

| 方法 | 前端路径 | Netlify 函数 | 权限 |
|---|---|---|---|
| POST | `/api/auth/login` | auth-login | 公开 |
| POST | `/api/auth/register` | auth-register | 公开 |
| POST | `/api/auth/logout` | auth-logout | 公开 |
| GET | `/api/auth/me` | auth-me | 登录 |
| GET | `/api/students` | students-list | 管理员 |
| POST | `/api/students` | students-list | 管理员 |
| GET | `/api/students/:id` | students-detail | 管理员 |
| PUT | `/api/students/:id` | students-detail | 管理员 |
| DELETE | `/api/students/:id` | students-detail | 管理员 |
| GET | `/api/students/mine` | students-mine | 学生 |

## 六、演示账号

| 角色 | 账号 | 密码 |
|---|---|---|
| 管理员 | `admin` | `admin` |
| 学生 | 自行注册 | 注册时设置（至少 6 位） |

## 七、本地校验结论

- 12 个 JS 文件全部通过 `node --check` 语法检查；
- `pg`/`bcryptjs`/`jsonwebtoken` 依赖安装成功；
- 模拟 Netlify 调用验证：登录返回 200 且带 Set-Cookie、分页 `LIMIT/OFFSET` 参数正确（page=2,size=5 → `[5,5]`）、未登录访问详情返回 401；
- 前置条件：需在 Netlify 配置 `DATABASE_URL` 与 `JWT_SECRET`，并在 Neon 执行 `database/schema.sql`。
