# Motty for Raycast · v0.2.0

在 macOS 上从 Raycast 打开本地终端、搜索已保存的 SSH/RDP 主机或输入地址连接。需要 [Motty 0.5.19 或更高版本](https://github.com/t8y2/motty/releases/latest)。

## 使用

在 Raycast 搜索 Motty，选择以下命令。在 Raycast Settings → Extensions 中可为每个命令单独绑定快捷键。建议把 Open Terminal 绑定到 ⌥T，插件不会修改系统快捷键。

| 命令 | 用途 |
| --- | --- |
| Open Terminal | 在已有窗口打开默认本地 Shell。Motty 未运行时启动应用。 |
| New Terminal Window | 在独立窗口打开默认本地 Shell。 |
| Open Finder Directory in Motty | 使用 Finder 首个选中项。文件取所在目录，文件夹直接打开。没有选中项时使用前台 Finder 窗口目录，没有窗口时沿用 Motty 默认目录。 |
| Search Hosts | 按名称、地址、端口、用户、分组、标签或协议模糊搜索。回车连接，⌘R 刷新。 |
| Quick Connect | 输入 example.org、ops@host:2222、ops@[::1]:22 或 rdp://user@pc。协议前缀优先于下拉选项。SSH 默认端口 22，RDP 默认端口 3389。 |
| Check Motty Compatibility | 查看安装路径、版本、数据库读取状态和各命令的前置条件。回车复制脱敏结果，⌘R 重新检测。 |

首次使用 Finder 命令时，macOS 可能询问是否允许 Raycast 控制 Finder。需要时可在“系统设置 → 隐私与安全性 → 自动化”中检查。权限被拒绝或路径不可用时会提示错误。路径作为独立参数传递，不执行剪贴板或文件名中的命令。

## 兼容性与隐私

- 优先检查 /Applications 和用户 Applications 下的 Motty.app，再通过 Raycast 搜索 dev.motty.app。读取 Info.plist 的 CFBundleShortVersionString，按命令比较版本。配置在 src/config/compatibility.ts。最低版本为 0.5.19，v0.2.0 在 0.5.22 上开发验证。更新的版本保留使用入口，诊断页会标出未经测试的版本。
- 三个本地终端命令独立运行，无需主机数据库。使用 Motty 的 --local-shell、--reuse-window 和 --dir 参数，沿用其 Shell 和启动设置。
- 远程连接与诊断使用 macOS sqlite3 只读查询 ~/Library/Application Support/motty/config.db，检查 records 表的必需列及未删除 SSH/RDP 记录的 payload.d 字段。空表允许通过。只取展示与目标匹配所需信息，默认协议为 SSH。查询不提取密码和私钥，不修改数据库。配置格式属于 Motty 内部实现，未来可能变化。
- 两个远程命令在发起连接前重新核对配置。Motty 按协议、地址、端口和可选用户名匹配，多条记录匹配时插件会阻止连接。地址和用户名会出现在进程启动参数中，请勿输入密码。认证、证书和 RDP 链接确认由 Motty 处理。
- 诊断结果仅表示版本与数据读取条件，不验证服务器可达性、登录或 Finder 授权。复制内容排除路径、用户名、地址和原始错误。插件不上传诊断或主机数据。

## 开发与安装

使用 Node.js 24 和 Raycast，在项目根目录执行 npm ci，然后执行 npm run dev 注册本地开发版。运行 npm test 和 npm run check 验证逻辑与类型。执行 npx ray bundle -o Motty.rayext 生成安装包，可在 macOS 上双击导入。开发版无需重复安装。

参考 Motty v0.5.22 的 [启动逻辑](https://github.com/t8y2/motty/blob/v0.5.22/internal/workbench/launch.go)和[本地终端参数](https://github.com/t8y2/motty/blob/v0.5.22/internal/workbench/local_launch_args.go)。图标来自 Motty.app，上架前需核对使用许可和 Raycast 作者账号。
