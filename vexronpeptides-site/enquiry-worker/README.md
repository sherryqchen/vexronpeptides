# 询价表单后端（Cloudflare Worker）

网站的询价表单和合作表单会 POST 到这个 Worker。Worker 校验内容后，通过 Cloudflare Email Service 把询价发到销售邮箱。邮件的 Reply-To 设为客户邮箱，直接点「回复」就能回复客户。

在 `source-materials/brand.json` 填好 `enquiryEndpoint` 之前，网站会继续使用原来的 mailto 草稿流程。所以先部署 Worker、再填地址，网站不会中断。

## 前提

- `vexronpeptides.com` 必须是你 Cloudflare 账号里的一个 zone（DNS 托管在 Cloudflare）。Email Sending 只能从已接入的域名发信。
- 需要一个 Cloudflare 账号。

## 部署步骤（在 `vexronpeptides-site/` 目录执行）

```sh
npx wrangler login
npx wrangler email sending enable notify.vexronpeptides.com   # 自动添加 SPF / DKIM 记录
npx wrangler email sending dns get notify.vexronpeptides.com  # 确认记录已生效（一般 5–15 分钟）
cd enquiry-worker && npx wrangler deploy
```

部署成功后，wrangler 会输出 Worker 地址，例如 `https://vexronpeptides-enquiry.<子域>.workers.dev`。把它加上 `/enquiry`，填进 `source-materials/brand.json`：

```json
"enquiryEndpoint": "https://vexronpeptides-enquiry.<子域>.workers.dev/enquiry"
```

然后重新构建并发布网站：`npm run build`。表单按钮会自动变成「Send enquiry」。

## 配置（`wrangler.jsonc` 的 `vars`）

| 变量 | 作用 |
| --- | --- |
| `TO_EMAIL` | 收询价的邮箱 |
| `FROM_EMAIL` | 发件地址，必须是已接入 Email Sending 的域名 |
| `ALLOWED_ORIGINS` | 允许提交的网站来源，逗号分隔。换域名或加 www 时记得更新 |

## 防垃圾

- 隐藏的 honeypot 字段（`fax`）。
- 打开页面后不到 2.5 秒就提交的请求，会被静默丢弃。
- 同一 IP 每分钟最多 5 次（`ratelimits` 绑定）。
- 只接受 `ALLOWED_ORIGINS` 里的来源。

如果垃圾询价仍然多，可以再加 Cloudflare Turnstile。

## 测试

`npm test` 会同时运行网站检查和 `enquiry-worker/test.mjs`（离线，模拟发信，不会真的发邮件）。

## 当前配置

发送接口：https://api.vexronpeptides.com/enquiry

收件人：info@vexronpeptides.com（已验证）。发件人：enquiries@notify.vexronpeptides.com。Reply-To 为客户填写的邮箱。

前端配置位于 source-materials/brand.json；网站与此 Worker 分别部署。允许正式域名、Sites 私有预览及本地 4173–4193 端口。
