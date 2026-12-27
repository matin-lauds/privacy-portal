# 隐私门户 Privacy Portal

**简体中文** · [English](README.en.md)

面向网站和应用的隐私中心设计与集成指南，覆盖数据导出、账号删除、登录历史、第三方授权处理和政策版本管理。配套 Node.js 模块提供五个纯函数，用于判断能否签发下载链接、核对近期身份验证证明，以及筛选本人可见的登录事件。

[策略模块](privacy-portal/assets/privacy-policy.mjs) · [工作流](privacy-portal/references/workflow.md) · [接口与数据契约](privacy-portal/references/integration.md) · [验收清单](privacy-portal/references/acceptance.md)

> 应用负责认证、授权、私有存储、签名、任务调度和数据库事务。函数仅根据传入的可信记录做判断，不会下载文件、删除账号、消费证明或发送邮件。

## 验证下载链接的有效期

使用 Node.js 20 或更高版本。模块使用 ES Module，无第三方运行时依赖。在应用目录中安装，或从本仓库根目录直接运行示例。

```sh
npm install github:matin-lauds/privacy-portal
```

将下例保存为 `demo.mjs`，执行 `node demo.mjs`。例中的账号、会话、任务和时间均为虚构数据。实际接入时应从已认证会话及服务端记录中获取这些值。

```js
import {
  exportObjectKey, exportDownloadDecision, deletionIntentAllowed
} from 'privacy-portal'

const nowMs = 1_900_000_000_000
const actor = { userId: 'demo_user', sessionId: 'demo_session' }
const job = {
  userId: actor.userId, id: 'export_1',
  state: 'ready', review: 'approved',
  objectKey: exportObjectKey(actor.userId, 'export_1'),
  expiresAtMs: nowMs + 2600
}
const request = { actor, job, nowMs, reviewRequired: true }
const decision = exportDownloadDecision(request)
console.log(decision.ok, decision.objectKey, decision.ttlSeconds)
console.log(exportDownloadDecision({ ...request, nowMs: nowMs + 2000 }).code)

const proof = {
  ...actor, purpose: 'delete-account', consumed: false,
  verifiedAtMs: nowMs - 1000, expiresAtMs: nowMs + 60000
}
const intent = { actor, confirmed: true, proof, nowMs }
console.log(deletionIntentAllowed(intent))
console.log(deletionIntentAllowed({ ...intent, proof: { ...proof, consumed: true } }))
```

```text
true demo_user/export_1.json 2
expired
true
false
```

首次判断时文件还剩 2.6 秒有效期，最多可签发 2 秒链接。两秒后只剩 0.6 秒，模块拒绝签发。最后两行分别展示未使用和已使用的删除证明，函数本身不会改变证明状态。

## 导出与下载

生成进度和审核结论是两个字段。生成任务可从 `queued` 进入 `processing`，完成后为 `ready` 或 `failed`，到期后由应用标记 `expired`。启用审核时，另行记录 `pending`、`approved` 或 `rejected`。文件已生成仍可能需要审核。

`exportObjectKey(subjectId, requestId)` 生成 `subjectId/requestId.json`。两个标识各限 1–128 个英文字母、数字、下划线或连字符，非法输入抛出 `TypeError`。下载时，`exportDownloadDecision` 按下列顺序判断，失败返回 `{ ok: false, code }`。

| 结果 | 触发条件 |
| --- | --- |
| `not_found` | 任务不存在、主体或编号无效，或任务属于其他账号。统一返回值避免披露其他账号的任务。 |
| `review_required` | 服务端启用了 `reviewRequired` 且审核结果尚未通过。默认关闭审核要求。 |
| `not_ready` | 任务状态不是 `ready`，或对象路径与账号、请求编号不一致。 |
| `invalid_expiry` | 当前时间、过期时间或链接寿命上限无效。时间使用毫秒，`maxSeconds` 使用正整数秒。 |
| `expired` | 文件已过期，或剩余时间不足一整秒。 |
| `ok: true` | 只对返回的 `objectKey` 签名。`ttlSeconds` 取文件剩余完整秒数与 `maxSeconds` 中的较小值，默认上限 900 秒。 |

创建任务时校验账号归属并使用幂等键。后台按明确的数据清单查询，排除密钥、恢复码与他人记录。必要数据读取失败时应记录失败，私有文件写入成功后再标记就绪。下载前重新认证并按需检查近期证明，定期清理过期对象。

## 账号删除与身份核验

1. **确认范围。** 说明不可逆操作、待处理导出和保留例外。`deletionIntentAllowed` 要求 `confirmed === true`，字符串 `"true"` 无效。
2. **校验证明。** `isRecentProof` 检查账号、会话和用途是否一致。删除要求用途为 `delete-account`，且 `consumed === false`。验证时间不能晚于当前时间，默认最多相隔 300,000 毫秒，证明的过期时间必须晚于当前时间。
3. **原子消费。** 在服务端事务中再次检查并消费未使用的证明，创建可重试、可追踪的清理任务。单次函数返回 `true` 无法避免并发重复提交。
4. **执行与报告。** 撤销会话、阻止新写入、处理在途任务，并按策略清理或匿名化数据。分别记录第三方授权撤销成功、失败或暂不可用的情况，向用户说明实际进度。

## 登录历史和政策版本

- `visibleLoginEvents` 仅保留本人在时间窗口内的有效记录，排除未来事件并按时间倒序排列。默认最近 7 天、最多 50 条，可配置 1–365 天和 1–100 条。结果只含时间、事件类型、提供商、设备及浏览器标签。界面仍需转义显示文本，数据库查询仍需限制归属和分页。
- 政策发布与同意记录属于集成流程。发布前校验管理员权限和修订版本，公开展示生效内容。由服务端记录用户实际看到的版本、确认账号与时间。具体保留规则和合规要求由接入方评估。

## 在编程助手中使用

在目标项目根目录运行以下命令，将包含 [SKILL.md](privacy-portal/SKILL.md)、示例和参考资料的内层目录复制到技能目录。跨项目使用时，将同一目录放到 `~/.agents/skills/`。其他兼容的编程助手也可以直接导入该目录。

```bash
git clone https://github.com/matin-lauds/privacy-portal.git
mkdir -p .agents/skills
cp -R privacy-portal/privacy-portal .agents/skills/
```

<details>
<summary>Windows PowerShell</summary>

```powershell
git clone https://github.com/matin-lauds/privacy-portal.git
New-Item -ItemType Directory -Force .agents/skills | Out-Null
Copy-Item -Recurse privacy-portal/privacy-portal .agents/skills/
```

</details>

下面的示例可直接用于 Codex。

> $privacy-portal 沿用现有会话与数据库，设计个人数据导出和删除工作流，验证跨账号请求、短时链接和证明重复使用。

## 验证

```sh
git clone https://github.com/matin-lauds/privacy-portal.git
cd privacy-portal
npm test
```

[六项单元测试](privacy-portal/assets/privacy-policy.test.mjs)覆盖对象路径、证明绑定与时效、下载归属与期限、审核状态、删除确认和登录事件筛选。接入时另测并发消费、存储签名、异步任务重试及第三方撤销失败。测试仅验证合成数据下的策略行为。

## 许可证

[MIT](LICENSE)。接入应用的其他依赖保留各自的许可证。
