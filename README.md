# Motty for Raycast

在 macOS Raycast 搜索 Motty，选择 Search Hosts 或 Quick Connect。首次安装可打开上级目录的 Motty.rayext。已注册开发版时无需重复安装。

- Search Hosts 使用 Raycast 模糊搜索，支持名称、地址、端口、用户、分组、标签和协议。回车连接，⌘R 刷新。协议关键词也参与模糊匹配，可能命中其他字段。
- Quick Connect 支持 example.org、ops@host:2222、ops@[::1]:22、rdp://user@pc。协议前缀优先于下拉框。请勿输入密码。SSH 默认为 22，RDP 默认为 3389。RDP 在 Motty 内确认。

## 实现和边界

适配 Motty v0.5.19 的默认数据目录。src/hosts.ts 用 macOS sqlite3 只读查询 ~/Library/Application Support/motty/config.db 的 records 表。只选未删除的 host 记录，取 payload.d 中的展示字段和端点，缺省协议视为 SSH。配置格式为内部实现，升级后可能变化。Quick Connect 同样需要可读的数据库来检查重名端点。

通过 /usr/bin/open -n -a 指定 Motty.app 并传递独立参数。SSH 用 ssh 加目标，RDP 用 rdp:// 链接。地址和用户名会出现在启动参数里。插件不查询密码、密钥或保险库，不上传主机数据。认证、主机密钥和证书校验由 Motty 负责。

对应上游 [launch.go](https://github.com/t8y2/motty/blob/v0.5.19/internal/workbench/launch.go)、[target.go](https://github.com/t8y2/motty/blob/v0.5.19/internal/workbench/target.go)、[workbench.go](https://github.com/t8y2/motty/blob/v0.5.19/internal/workbench/workbench.go)。Motty 按协议、地址、端口和可选用户名匹配，未提供按记录 ID 启动的接口。发现多条匹配时中止。数据库与运行中客户端状态不同步时，客户端仍可能按临时目标处理。

## 开发

使用 Node 24，依次执行 npm ci、npm test、npm run check、npm run dev。打包执行 npx ray bundle -o ../Motty.rayext。发布前核对 package.json 中的 Raycast 作者账号、应用图标使用许可和商店资料。当前图标取自本机 Motty.app。
