# 隐私门户 Privacy Portal

[English](README.md) · [简体中文](README.zh-CN.md)

一个可复用的 Agent Skill 和无第三方依赖的 Node.js 策略校验模块，用于构建应用自己的隐私中心。接入时复用目标应用现有的认证、数据存储、私有文件存储、邮件服务及后台管理员权限。

## 功能

| 功能 | 指南范围 |
| --- | --- |
| 个人数据导出 | 持久化任务状态、按账号范围导出、私有文件、有效期、限时签名下载链接及可选的独立审核 |
| 永久删除账号 | 明确确认、最近且与用途绑定的身份核验、一次性挑战、幂等清理、撤销会话及准确报告第三方处理结果 |
| 登录历史 | 仅本人可见、限定保留期、安全展示事件记录 |
| 法律文件 | 公开只读的生效版本、受保护的发布流程、修订冲突检测及安全渲染 |
| 协议同意 | 绑定真实展示版本的同意记录，账号和接受时间由服务端确定 |
| 后台工作流 | 显式权限校验、区分生成与审核状态、最小化审计及安全重试 |

本项目不包含生产账户资料、应用密钥、服务器配置或远程身份服务，也不构成法律合规认证。请根据目标应用的法律义务、保留政策、身份安全与审核流程进行适配。

## 1. 安装 Agent Skill

从目标项目克隆仓库，将含有 `SKILL.md` 的**内层**文件夹复制到技能目录：

```bash
git clone https://github.com/auraliushale-rgb/privacy-portal.git
mkdir -p .agents/skills
cp -R privacy-portal/privacy-portal .agents/skills/
```

Windows PowerShell：

```powershell
git clone https://github.com/auraliushale-rgb/privacy-portal.git
New-Item -ItemType Directory -Force .agents/skills | Out-Null
Copy-Item -Recurse privacy-portal/privacy-portal .agents/skills/
```

如需全局使用，将内层文件夹复制到 `~/.agents/skills/`。在 Codex 中调用：

```text
$privacy-portal
```

示例：“使用 privacy-portal Skill，基于我现有的账号 API、数据库和设计体系构建隐私中心，包括数据导出、永久删除账号、登录历史及版本化隐私政策。”

其他支持 Agent Skills 的编程助手也可按自身安装流程导入同一文件夹。

## 2. 调用运行时校验模块

环境：Node.js 20 或以上、npm、可信服务端环境。

```bash
npm install github:auraliushale-rgb/privacy-portal
```

```js
import { exportDownloadDecision, deletionIntentAllowed } from 'privacy-portal';

// actor 与 exportJob 来自你自己的已验证会话和数据库。
const decision = exportDownloadDecision({
  actor: verifiedActor,
  job: exportJob,
  reviewRequired: false // 由服务端配置的审核策略
});

if (decision.ok) {
  // 仅为 decision.objectKey 签发链接，期限为 decision.ttlSeconds。
}
```

`exportObjectKey` 校验对象路径组成部分；`exportDownloadDecision` 校验归属、可选审批、生成状态、规范对象路径及有效期；`isRecentProof` 核验可信服务端证明的账号、会话、用途及时间；`deletionIntentAllowed` 检查明确确认和相应用途证明；`visibleLoginEvents` 投影本人可见的限定登录记录。

这些是纯函数，不会自行访问第三方、签署令牌、修改数据库、读写文件、验证实际会话、消费一次性证明、后台删除或执行限流。目标应用须提供可信状态、事务防重放及路由权限校验，并实现实际操作。

## 3. 工作流

1. **数据访问：** 验证当前账号，创建一个持久化导出任务，仅汇总授权数据集，在私有存储成功后记录完成状态。
2. **下载：** 检查所有权和配置要求的身份核验，仅对校验后的精确对象签名，链接期限不超过文件有效期；清理过期文件。
3. **删除：** 明确确认并要求近期且与用途绑定的身份核验；消费一次性证明后加入幂等且可审计的清理任务。尽可能撤销会话和第三方授权，如外部撤销失败或不可用，应如实报告。
4. **安全活动：** 仅读取本人登录记录，执行保留期限与分页；对有限长度的展示标签进行转义。
5. **法律内容：** 员工经授权发布版本，使用乐观并发校验，安全处理渲染文本，只将已生效政策公开，并记录实际展示版本的同意凭证。

## 4. 文件与参考

- [Skill](privacy-portal/SKILL.md)
- [工作流设计](privacy-portal/references/workflow.md)
- [集成契约及路由示例](privacy-portal/references/integration.md)
- [验收清单](privacy-portal/references/acceptance.md)
- [纯策略校验模块](privacy-portal/assets/privacy-policy.mjs)
- [测试](privacy-portal/assets/privacy-policy.test.mjs)

## 5. 运行测试

```bash
npm test
```

六项单元测试覆盖路径穿越拒绝、账号/会话/用途绑定与证明时效、导出归属/期限及链接寿命上限、生成与审核状态区分、删除确认，以及登录历史筛选。请使用合成数据开展所有集成测试。这些测试不认证线上服务或法律合规。

## 许可证

[MIT](LICENSE)。接入应用的第三方依赖仍适用各自的许可证。
