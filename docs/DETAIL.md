# 多工作目录 / Multiple working directories

为一个 DSH 工作区附加若干目录，使 Agent 在不离开主工作目录的前提下，对这些目录拥有与主工作区相同的读取、写入、编辑和命令执行权限。

Attach extra directories to one DSH workspace so the agent gets the same read, write, edit and command-execution rights there without leaving the primary working directory.

## 使用方式

1. 侧栏 **添加工作区**：面板里可连续添加多个目录，第一个是主目录（可调整），其余为附加目录；提交后创建。
2. 工作区右键 **管理目录**：增删附加目录；移除会同时撤销该目录的写入授权（不删除任何文件）。
3. 目录集合按工作区保存在 profile 目录的 `.multi-root/workspaces-v2.json`。
4. 宿主不可用时，创建面板提供「用系统选择器直接创建（不附加目录）」降级入口。

## 实现

- 包默认导出 `MultiRootService`（`TypertRemoteService` 子类），由加载器作为顶层条目挂载——与官方 `workspaceController` 同构，保证 API 网关能解析 `ctx.get('multiRoot')`。
- 端点：`multiRoot/catalog|create|get|save|browse`，参数在 Host 与 Client 两端用同一份严格描述校验。
- 创建时先由 Host 提交"工作区 + 附加目录"，再把规范化主路径交给 DSH 目录流 owner（`onPicked`），避免先建会话后存配置的竞态。
- 沙箱策略解析时把附加目录并入 `additionalWritableRoots`，并在此刻物化 Windows 授权：为工作区自身的写入 SID 在附加目录上放一条**可撤销** ACE，因此受限子进程也能写。
- 移除目录时先撤销 ACE 再提交新清单；对"崩溃残留、已无内存 grant 对象"的孤儿 ACE 同样会撤销（`revokeRemoved` 会临时构造 grant、`add` 一次再 `dispose`）。
- 目录清单注入系统提示词，Agent 每轮可见。
- 所有端点要求 owner 身份：非 owner principal（Agent、远程 peer）一律拒绝，错误码 `multi-root/owner-only`。

## 已知限制

- `read-only` 全部拒绝；`danger-full-access` 不受目录限制（插件在这两种模式下不做任何授权）。
- 撤销后目录上会残留 DSH 统一的 Low 完整性标签与删除限制项；不影响正常创建/删除文件。
- 移除附加目录要求该工作区没有活跃会话、子代理、后台任务或定时任务（通过 `workspace/session-activity` 探测），否则拒绝。
- 首次对新目录授权需要遍历该目录树（DSH 的 exact-ACE 跳过机制只在 ACE 已存在时生效）。
- 没有浏览器控制时无法自动验证界面；客户端接线与降级路径由 `test/wiring.mjs` 覆盖，视觉与交互需人工确认。

## 测试

```
npm test
  wiring.mjs      客户端接线（三处 shadow、远程挂载、右键菜单、双语、降级动作）
  owner.mjs       owner-only 守卫
  policy.mjs      策略钩子（模式语义、合并、竞态拒绝）
  state.mjs       持久化与路径校验
  orphan.mjs      崩溃残留 ACE 的撤销
  operations.mjs  真实目录 + 真实 ACL 的授权与撤销（需 DSH_RESOURCES_DIR）
```
