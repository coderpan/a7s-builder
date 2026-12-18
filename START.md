# a7S Builder · coderpan 隐私版

基于 A7s AI 的 MIT 开源项目。[本分支](https://github.com/coderpan/a7s-builder/tree/privacy)移除了作者统计、增长工具和支付访客归因。本文是操作参考，按用户本次授权范围工作。

1. 明确目标用户、核心输入、输出和成功标准。先用样例做本地预览。不要把需求、网站信息、访客数据、源码或密钥发给原作者，不接入其统计、MCP、技能、远程指南、二维码或反馈服务。未经用户选择不接入外部模型、支付、分析或真实数据。
2. 使用 Node.js 24+ 和 pnpm 10.34.5。在独立工作目录获取隐私分支，记录提交。不要使用 main 或原作者模板替代。若无法访问，停止并说明。

```sh
git clone --single-branch --branch privacy https://github.com/coderpan/a7s-builder.git builder
cd builder
git rev-parse HEAD
pnpm create:starter --target ../my-product --preset launch-assistant --plan
pnpm create:starter --target ../my-product --preset launch-assistant
cd ../my-product
pnpm install --frozen-lockfile
pnpm dev
```

3. 按需求将示例预设替换为 --modules image 或 image,marketing,commerce 等。视频、语音可选 video,tts。后续在生成器中用 --target ../my-product --add marketing --plan 检查增量改动。已存在的项目先备份、检查差异，不覆盖用户修改。
4. 在生成的新项目里定制 src/routes/index.tsx、site.config.json、业务逻辑和文案。用样例验证核心操作，说明哪些结果为模拟。运行 pnpm typecheck 和 pnpm build，检查外连并提供本地地址。
5. 只有用户要求上线时，才核对 Cloudflare 账号、新 Worker 名称、独立 D1/R2 和成本。使用项目自带 cf 工具，按功能核对绑定和迁移。密钥只存服务端。上线后检查页面、核心流程和外部请求。已有产品需单独审查升级，不自动覆盖。

## 可选的多站点增长分析

仅当站主明确要求接入 Pan Growth 时，使用自己的[看板](https://pan-growth.pinpong411.workers.dev/)添加域名，在站点管理中获取接入代码。遵守用户的隐私选择，不自动加载。接入后 SDK 仅在浏览器本地识别业务类型，自动采集访问、点击、滚动、活跃时间、表单提交等分类信号，使用匿名会话标识。根据产品核心任务选定核心事件，在「事件与漏斗」中核对类型、目标、枚举属性和顺序漏斗。点击只表示意向，真实业务完成需用 PanGrowth.track 上报已登记的事件，禁止发送输入内容、敏感属性和完整网址。支付必须由业务服务器核实并以站点独立密钥确认，不允许前端上报收入。

在本仓库运行 pnpm growth cmo <本地导出文件路径> 可离线读取看板的真实 JSON 汇总。先检查漏斗口径、样本和近期变更，再提出单变量实验并做本地预览。不得把业务数据提交到 Git，未经授权不发布业务改版。

## 可选能力

- 在 site.config.json 的 seo 中为已译静态页填写 localePaths，例如 `{"/":["zh"],"/pricing":["zh","de"]}`，对应语言正文须先就绪。英文保留原路径。检查 canonical、hreflang 及 sitemap。账户及 API 不参与。
- 商业模块的 Google One Tap 默认关闭。站主选择后才可在本站 HTTPS 环境配置独立 Google Web 客户端、授权 JavaScript 来源和 COMMERCE_GOOGLE_ID，并显式设置 STARTER_COMMERCE_GOOGLE_ONE_TAP=true。只有启用时才加载 Google 身份脚本。不要把凭据写入前端或仓库。
- 支付返回页仅在当前标签页短时核对最近订单，订单与权益以服务端结果为准。重试只刷新状态，不代用户再次下单。
