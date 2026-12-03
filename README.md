# VexronPeptides

网站源码位于 `vexronpeptides-site/`。可直接在本目录执行：

```sh
npm run build
npm run dev
```

预览地址：http://127.0.0.1:4173

当前项目无第三方构建依赖，不需要先运行 `npm install`。构建文件输出到 `vexronpeptides-site/dist/`。修改页面模板或数据后，重新执行 `npm run build` 并刷新浏览器。

完整说明见 [vexronpeptides-site/README.md](vexronpeptides-site/README.md)。

本地预览默认使用 4173；端口占用时自动尝试后续端口，以终端输出的 Local 地址为准。可通过 `PORT=4200 npm run dev` 指定起始端口。
