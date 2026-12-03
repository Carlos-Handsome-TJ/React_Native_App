# ReactApp

Expo SDK 58、React Native 0.88、Expo Router 和 TypeScript 项目。首页可以检查 Spring Boot API 的连通性，授权登录页预留了微信和支付宝入口。

## 启动

需要 Node.js 22 LTS（22.13 及以上）与 npm，也可使用兼容的 24 或 26 LTS。Windows PowerShell 中使用下列命令。

```powershell
cd F:\App\ReactApp
node --version
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run web
```

浏览器默认访问 http://localhost:8081。启动后端，再点击首页的「检查后端连接」。若 Metro 因端口占用换了端口，请把浏览器的实际来源添加到后端的 `APP_CORS_ALLOWED_ORIGINS`，然后重启后端。

- Android 模拟器使用 `npm.cmd run android`，需要 Android Studio、Android SDK 与已启动的模拟器。示例 `.env` 中的地址要改为 `http://10.0.2.2:8080`。
- 真机使用同一局域网与 SDK 58 兼容的 Expo Go，执行 `npm.cmd start` 后扫码。把 `.env` 中的 API 地址换成电脑的局域网 IP，后端用 `SERVER_ADDRESS=0.0.0.0` 监听，并允许可信网络访问相关端口。Windows 可以用 iPhone 真机联调，本地 iOS 模拟器需要 macOS。
- 修改 API 地址后重启 Expo。所有 `EXPO_PUBLIC_` 变量都可被客户端读取，平台密钥应由服务端保管。

## 目录和职责

| 位置                   | 职责                                                   |
| ---------------------- | ------------------------------------------------------ |
| `src/app/`             | Expo Router 路由和导航布局                             |
| `src/features/system/` | 首页、健康检查组件、管理请求状态的 Hook 和健康接口调用 |
| `src/features/auth/`   | 授权登录页、各登录方式的状态数据和共用展示组件         |
| `src/services/api.ts`  | 统一 HTTP 请求、超时与 API 错误                        |
| `src/config/env.ts`    | 读取公开环境变量及本机开发默认地址                     |
| `.env.example`         | 公开 API 地址示例                                      |
| `package-lock.json`    | npm 依赖锁定                                           |

## 代码规范

- 组件和组件文件使用 PascalCase，Hook 使用 `use` 前缀。路由文件遵循 Expo Router 的命名约定，负责路径、导航配置和页面绑定。
- 页面组件负责组合界面。业务区域和在同一模块中复用的展示内容放在 `components/`，包含请求或状态逻辑的自定义 Hook 放在 `hooks/`。样式用 `StyleSheet.create` 放在组件文件中。
- 保持 TypeScript 严格模式。纯类型用 `import type` 导入，API 响应等外部数据先按 `unknown` 接收，再用运行时检查收窄类型。
- ESLint 10 检查 React Hooks、异步调用、未使用变量和导入顺序。Prettier 统一 2 空格缩进、双引号、分号及 LF 换行。

## 提交规范

提交消息遵循 Conventional Commits，格式为 `type(scope): 描述`，其中 `scope` 可省略。

- `feat(auth): 添加授权登录入口`
- `fix(system): 修复健康检查失败提示`
- `docs: 更新启动说明`

在 Git 仓库中执行 `npm.cmd ci` 会安装 Husky 钩子。`git commit` 时，Commitlint 会检查提交消息并拦截不符合规范的提交。已有依赖时可运行 `npm.cmd run prepare` 安装钩子。

## 检查与构建

```powershell
npm.cmd run check
npm.cmd exec -- expo install --check
npm.cmd run build:web
```

`check` 依次执行 ESLint、Prettier 格式检查和 TypeScript 类型检查。可用 `npm.cmd run lint:fix` 修复可自动修复的规则问题，再用 `npm.cmd run format` 整理格式。

Web 构建输出到 `dist/`。如需检查 Android 和 iOS 的应用代码打包，可运行 `npm.cmd exec -- expo export --platform android --platform ios`。发布时请为路由（例如 `/login`）配置回退到 `index.html`。
