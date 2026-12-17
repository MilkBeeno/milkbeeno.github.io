# GitHub 投稿与审核

公开内容以 `data/articles.json` 为准，浏览器 localStorage 只保存私人草稿；旧的本地文章仍留在原存储键中，不会混入公开列表。

1. 访客在 `editor.html` 填写文章，点击“提交审核”，再通过 GitHub 新建 Issue 完成提交。此步骤需要 GitHub 登录。
2. 投稿正文使用固定标记和 JSON 代码块，长文章提供复制后粘贴的入口。未真正创建 Issue 时网页不会声称已提交。
3. 只有仓库所有者 `MilkBeeno` 新增的 `/publish` 或 `/reject` 评论会被接受。评论需只包含该命令。
4. `/publish` 将批准事件中的稿件快照写入 `data/articles.json`，提交到 main 并直接部署 Pages；`/reject` 只关闭 Issue。公开仓库的待审核稿件在 GitHub 仍然可见。
5. 修改和删除也使用申请；访客不能直接写仓库、修改公开文章或批准自己。无需在网页中配置任何密钥。

GitHub Pages 的发布源需设为 **GitHub Actions**。工作流仅打包网站文件，不发布 scripts、tests 和工作流目录。已有 main 分支保护规则如禁止 Actions 写入，需改为经 PR 合并的数据发布流程。

运行验证：`node --test tests/moderation.test.cjs`。

## 本地图片

编辑器图片按钮选择本机 JPG、PNG、WebP（原文件最大 15MB），压缩为 JPEG 随 JSON 稿件提交。为适配 GitHub Issue 正文上限，单张压缩后约不超过 21KB，图片和正文总容量受 60KB HTML 上限约束；不支持保留原图质量。审核通过后工作流校验 JPEG 字节签名，以内容哈希命名存入 `images/submissions/`，文章自动使用仓库路径。未经审核不写入仓库。
