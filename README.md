# dsh-multi-root-workspace

为 DeepSeek Harness 的一个工作区附加多个目录：创建工作区时可以直接选择多个文件夹，之后随时增删；附加目录与主目录拥有相同的读、写、编辑与命令执行权限。

Attach several directories to one DSH workspace: pick multiple folders while creating it, manage them later, and give them the same read/write/edit/command rights as the primary directory.

## 功能

- **创建时多选**：接管 DSH 的「添加工作区」目录流，面板里逐个添加文件夹，第一个为主目录，其余为附加目录。
- **按工作区持久化**：目录集合保存在 profile 的 `.multi-root/workspaces-v2.json`，重启后保留。
- **权限等同**：`workspace-write` 下，附加目录并入 `additionalWritableRoots`（文件工具），并在 Windows 上为工作区的写入 SID 追加**可撤销** ACE（受限子进程也能写）。
- **安全撤销**：移除目录时先撤销 ACE 再提交新清单；崩溃残留的孤儿 ACE 也会在下次移除时清理。
- **可见性**：输入框 dock 区显示 `N 个目录` 胶囊，点击查看当前工作区的目录清单，并可进入「管理目录」。
- **切换主目录**：管理面板可把某个附加目录提升为新工作区的主目录（会话 cwd 不可变，因此新建工作区，原主目录转为附加目录）。

## 安装

```bash
dsh plugin --profile <profile> add <本目录路径>
```

或在 DSH 的插件页面通过「添加插件」安装本地目录。

## 配置

插件行 id 为 `multi-root`，无需配置项：

```yaml
- id: multi-root
  name: 'dsh-multi-root-workspace'
```

## 已知限制

- 主目录由会话 cwd 决定且不可变，因此不能原地移除或替换；「设为主目录」会新建一个工作区。
- Windows 下 `workspace-write` 的进程写入授权依赖 ACL：首次为某目录授权需要遍历其目录树。
- 撤销授权后目录会残留 DSH 统一的 Low 完整性标签与删除限制项，不影响正常建删文件。
- 移除目录要求该工作区没有活跃会话、子代理、后台任务或定时任务。
- `read-only` 全拒绝；`danger-full-access` 不受目录限制。

## 开发

```bash
node build-client.mjs   # 由 client-source.js + remote-definition.js 生成 client.js
npm test                # wiring / owner / policy / state / promote / orphan / operations
```

`operations` 与 `orphan` 两组需要 `DSH_RESOURCES_DIR` 指向 DSH 安装的 `resources` 目录（读取其中的 Windows ACL 绑定）。

## 结构

| 文件 | 作用 |
|---|---|
| `index.js` | Host 服务（`multiRoot` 端点）、沙箱策略钩子、系统提示词 |
| `operations.js` | 目录集合操作：创建、保存、提升主目录、策略增强 |
| `workspace-state.js` | 持久化、路径校验、可撤销授权集合 |
| `remote-definition.js` | Host/Client 共用的严格参数描述 |
| `client-source.js` / `client.js` | 浏览器端：目录流接管、dock 胶囊、管理面板 |
