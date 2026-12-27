# DataForge Academy V2 — 静态网站

纯静态网站，不需要服务器程序。把这个文件夹里的全部内容放到 GitHub Pages（或任何静态托管）根目录即可：

1. 新建一个公开仓库（例如 `dataforge-academy`），把本文件夹全部内容上传到仓库根目录。
2. 仓库 Settings → Pages → Source 选 `main` 分支、`/ (root)`。
3. 几分钟后用 `https://<你的用户名>.github.io/dataforge-academy/` 打开。

本机预览：在这个文件夹里运行 `python3 -m http.server 8000`，再打开 http://localhost:8000/ （直接双击 index.html 不行，浏览器不允许本地页面读取数据文件）。

注意：静态网站的答案文件（ans/、ref/、dl/teacher/）任何人都能直接下载。放到公开仓库前请确认你接受这一点。
进度只存在浏览器的 localStorage 里；换设备请用「进度」页导出/导入。
