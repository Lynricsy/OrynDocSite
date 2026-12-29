## 说明

### 运行位置

`oryn thread` 在你的电脑上与执行环境（orb）内都能运行，按当前位置选择实现；判定方式见[命令行总览](/reference/cli/)。在环境内运行时，调用方线程取自环境变量 `ORYN_THREAD_ID`。

| 子命令 | 你的电脑 | 环境内 |
|---|---|---|
| `new` | 可用 | 在本项目开一个子线程；只接受 `--title`、`--type`、`--json` |
| `show` | 可用 | 可用；不支持 `--entries` |
| `send` | 可用 | 可用 |
| `wait` | 不可用，改用 `oryn thread attach --exit-on-idle` | 可用 |
| `list`、`archive`、`rpc`、`abort`、`fork`、`restore`、`attach` | 可用 | 不可用 |

### 访问令牌

凭据是访问令牌（`oat_…`，例如设了 `ORYN_API_URL` 与 `ORYN_API_TOKEN=oat_…`）时，`new`、`show`、`send` 改走[对外线程 API](/reference/api-guide/#对外线程-api)，各自只接受一部分参数；其余子命令报 `访问令牌只能用于 oryn thread new / show / send` 并以 2 退出，不发请求。在环境内设了访问令牌时同样如此。

| 子命令 | 访问令牌下 |
|---|---|
| `new` | 只接受 `--project`（项目名或 id，原样交给服务端解析）、`--title`、`--label`、`--json`；标准输出打印线程 id，标准错误打印网页地址。线程一律新建环境、不可信，见[令牌、设备与单向信任](/security/tokens-trust/#访问令牌能做什么不能做什么) |
| `show` | 只接受 `--json`、`--entries`；打印 ID、标题、state、status、settled、项目、标签、URL、更新时间与最后一条回复（令牌有读消息的作用域时）；`--entries` 读完全部消息，逐条打印 `[role] text` |
| `send` | 只接受 `--queue`；服务端受理即返回，不等 Agent 应答 |

不支持的参数（包括 `new --model`、`send --timeout`）是调用错误，退出码 2，不发请求。只能读写这个令牌自己建的线程。

### `oryn thread restore`

线程所在的环境长期不用会被保存并释放（见[环境如何随线程生灭](/guide/environments/lifecycle/)）。`oryn thread restore <id>` 立即把它恢复到一台新环境，同一环境上的其它线程（含已归档的）一起改绑过去；上一次恢复失败时用它重试。直接向线程发消息同样会触发恢复，消息在恢复完成后送达。命令受理后立即返回，已有未结束的恢复时打印那一次；输出格式同 [`oryn orb swap`](/reference/cli/orb/)（`kind` 为 `restore`，另有 `archive` 一行），`--json` 输出原始结果。进度看 `oryn thread show <id> --json` 的 `workspace` 字段。线程还有环境时报 `conflict`，备份已过期或被删除时报 `no_orb`，退出码都是 1。

### 退出码

| 命令 | 退出码 |
|---|---|
| `oryn thread wait` | 0 线程静止；2 调用错误（不在环境内、控制口出错、不允许的目标、`--timeout` 不在 (0, 24h] 之内）；3 线程在等你回答；4 线程出错；124 等待超时 |
| `oryn thread attach --exit-on-idle` | 见到一个回合结束后：线程 idle 为 0，awaiting_input 为 3，error 为 4；在环境内调用为 2；尚未登录为 1 |
| 其它子命令 | 0 成功；1 错误；2 调用错误（含在环境内调用不可用的子命令） |

### 相关指南

- [新建线程与选择执行位置](/guide/threads/new-thread/)
- [回退、分叉与会话树](/guide/threads/rewind-fork/)
- [浏览器 Profile：复用登录态](/guide/workbench/browser-profiles/)
- [在自己的机器上跑线程（Runner）](/guide/environments/runner/)
- [在 box 上开线程](/guide/boxes/threads-on-box/)
- [命令行 oryn](/guide/clients/cli/)
