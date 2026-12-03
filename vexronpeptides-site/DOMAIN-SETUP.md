# vexronpeptides.com 域名配置

站点端已添加域名，等待 DNS 验证。保留站点现有的仅所有者访问权限；域名绑定不等于公开访问。

在域名的 DNS 平台配置以下记录。若平台自动追加根域名，只填写主机记录列。

| 类型 | 主机记录 | 值 |
| --- | --- | --- |
| A | @ | 162.159.143.30 |
| A | @ | 172.66.3.26 |
| TXT | _openai-site-verification | openai-site-verification=FSjfAvzLlnv7Fsead-SOA8Th8UcZDeXWDX6sovt1ud8 |
| TXT | _cf-custom-hostname | a3d84da5-5ecb-49ad-8720-3608cce33231 |

请检查现有根域名 A、AAAA、CNAME 记录是否指向旧网站，确认切换后再替换冲突记录。不要删除邮件使用的 MX、SPF、DKIM、DMARC 记录。

验证成功及 TLS 证书就绪后，域名才可访问。当前只配置根域名，未配置 www。

网站 `source-materials/brand.json` 已将正式域名设为 https://vexronpeptides.com。构建产物的 canonical 与社交分享元数据采用该域名。正式收件邮箱为 info@vexronpeptides.com。
