## 说明

### 运行位置

| 子命令 | 运行位置 |
|---|---|
| `ls`、`show`、`metrics`、`pause`、`resume`、`rm`、`swap` | 你的电脑：用 `oryn login` 的凭据调用控制面 API |
| `desktop`、`service`、`setup` | 只在执行环境（orb）内：经 orbd 本地控制口 `~/.oryn/orbd.sock` 执行。环境变量 `ORYN_ORB` 不是 `1` 时报错；orbd 未运行时报找不到控制口 |

Runner 上的线程不设置 `ORYN_ORB`，`desktop`、`service`、`setup` 在 Runner 上不可用。

### 退出码

| 命令 | 退出码 |
|---|---|
| `oryn orb setup run` | 0 成功；1 失败；2 调用错误 |
| `oryn orb service start`、`oryn orb service restart` | 0 全部服务 running；1 有服务不是 running；2 调用错误。不带服务名的 `start` 不把你手动停掉的服务算作失败 |
| `oryn orb desktop …` | 0 成功；1 未就绪、桌面未启用或启动失败；2 调用错误（不在环境内、orbd 不可达等） |
| `oryn orb swap` | 0 已受理；1 错误（含服务端拒绝，例如 `swap_unsupported`、`swap_same_type`、`orb_swapping`）；2 调用错误（缺少 `--type`） |
| 其它子命令 | 0 成功；1 错误 |

`oryn orb service` 的输出约定：每个受影响的服务向 stderr 写一行 `<name>: <status>, port <port>`；服务未停止、未失败且有 Portal 地址时，再向 stdout 写一行 `<Portal 地址>/`。

### `oryn orb desktop status` 的输出

每项一行，依次为：

| 行 | 内容 |
|---|---|
| `display <显示> ready` 或 `display <显示> not ready` | 图形桌面是否就绪 |
| `browser <状态>` | 桌面浏览器的状态 |
| `cdp <地址>` | `browser` 工具附着的 CDP 地址 |
| `profile <名字>` | 当前 Profile；不用 Profile 时为 `profile none` |
| `control <状态>` | 桌面控制状态：`idle`、`agent`、`user`，或 `ask <事项>: <原因>`；`ask` 期间主人同时接管了桌面时追加 `(user holds control)` |
| `proxy …` | 桌面浏览器的出口，见下 |

`proxy` 一行的取值：

- `proxy direct`：直连。
- `proxy <代理名> (via profile)`：经当前 Profile 绑定的出口代理。
- `proxy <代理名> (via override)`：经主人给这台环境临时选的出口代理。
- 所选代理已被删除时，代理名写作 `(deleted proxy)`，浏览器的连接一律被拒。
- `proxy unconfigured`：转发器还没收到控制面的出口配置，浏览器的连接一律被拒。
- `proxy unsupported`：环境里的 `orbd` 没有出口转发器（镜像早于这项功能），浏览器直连。

出口出错时，这一行末尾追加 `error <错误码>: <说明> (<RFC 3339 UTC 时间>)`，错误码为 `proxy_unreachable`（连不上代理；说明里只有代理名，没有地址）、`proxy_auth_failed`（代理拒绝了凭据）、`proxy_refused`（代理拒绝建立连接）、`proxy_missing`（所选代理已被删除）、`tunnel_limit`（连接数用完）、`link_down`（环境与控制面断开）等；单个目标被拒（`target_denied`，例如内网地址）不算出口出错，不出现在这里。下一次连接成功后消失。出口出错时，请主人检查代理，不要尝试绕过。

`--json` 输出原始结果。

### `oryn orb swap` 的输出

`oryn orb swap <orb-id> --type <类型>` 把这台环境连同其上全部线程换成另一种类型；加 `--provider <provider-id>` 且与来源不同时换到另一个 provider（跨 provider 热换：不拍快照，而是导出、导入工作区，被 `.gitignore` 忽略的文件、`~/workspace` 之外的家目录文件、系统软件包与运行中的进程不随迁）。`oryn orb swap cancel <orb-id>` 取消，`oryn orb swap rollback <新 orb-id>` 把线程搬回保留的旧环境。三者都在受理后立即返回，每项一行输出这次搬迁（[`oryn thread restore`](/reference/cli/thread/) 的输出格式相同）：

| 行 | 内容 |
|---|---|
| `id` | 搬迁 id（`swp_…`） |
| `kind` | `snapshot`（热换）、`rollback`（回滚）、`transfer`（跨 provider 热换）或 `restore`（恢复已保存的工作区） |
| `stage` | `quiesce`（等全部线程当前回合结束）、`snapshot`、`export`（导出工作区）、`create_orb`、`import`（导入工作区）、`probe`、`rebind`；终态 `done`、`failed`、`cancelled` |
| `from` / `to` | 被换下的环境与目标环境；目标还没建出来时为 `-` |
| `type` / `provider` | 目标类型与 provider |
| `threads` | 一起搬迁的线程数（含已归档的） |
| `archive` | `transfer` 的中转归档或 `restore` 恢复的备份（`wsa_…`）；没有时没有这一行 |
| `cancellable` | 现在能否取消（只在 `quiesce` 阶段为 `true`） |
| `retain until` | 完成后旧环境保留到此刻（本地时间），之前可以回滚；不保留时没有这一行 |
| `error` | 失败时为 `<错误码>: <说明>`，错误码为 `quiesce_timeout`、`snapshot_failed`、`create_failed`、`probe_failed`、`threads_changed`、`rebind_failed`，以及跨 provider 热换与恢复的 `export_failed`、`import_failed`、`quota_exceeded`、`untrusted_profile` |

之后的进度用 `oryn orb show <orb-id>` 查看其 `swap` 字段；完成后在新环境上出现 `rollback` 字段（旧环境与保留截止时间）。`--json` 输出原始结果。

### 相关指南

- [环境如何随线程生灭](/guide/environments/lifecycle/)
- [受管服务与 Portal 预览](/guide/workbench/portal-services/)
- [远程桌面与人机接管](/guide/workbench/desktop/)
- [环境配置：setup、resume、快照与预热](/guide/projects/environment/)
- [`.oryn/services.yaml`](/reference/project-files/services-yaml/)
- [`.oryn/setup` 与 `.oryn/resume`](/reference/project-files/setup-resume/)
