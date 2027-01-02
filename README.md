# 浅水区：加密货币交易练习

打开：https://juyi1223.github.io/crypto-practice/

一个从零学交易的练习软件。钱是虚拟的，行情是模拟的，不连接任何交易所、钱包或银行，也不构成投资建议。

- **行情**：2026-12-30 以前是真实历史，以后把 2023 到 2026 年的真实涨跌节奏随机接在一起，每秒更新。它不是此刻的真实价格，也不预测未来。
- **数据**：存在你自己的浏览器里，第一次打开以后没有网也能用。
- **同步**：可以把记录存到你自己的私有仓库 `crypto-practice-records`，步骤在软件里。钥匙只留在你的设备上。这个公开仓库里没有任何个人记录。

## 选币工作台

`desk/` 里是另一个网页：https://juyi1223.github.io/crypto-practice/desk/ 。它用真实行情，每天早上列出该看的币，说明见 [desk/README.md](desk/README.md)。

## 给改代码的人

没有构建步骤，全是普通的 HTML、CSS 和 JavaScript。改完以后运行 `python3 tools/build.py`，它会给文件换上新版本号，再提交到 `main`，网页几分钟内更新。

| 文件 | 内容 |
| --- | --- |
| `mkt.js` | 模拟行情：由日期算出每一秒的价格、K 线、买卖盘 |
| `sim.js` | 把行情接到软件里，管快进 |
| `engine.js`、`fut.js`、`pay.js` | 现货、合约、买币和提现的计算 |
| `app.js`、`futui.js`、`pro.js`、`ffui.js` | 界面 |
| `lessons*.js`、`widgets*.js`、`drills.js` | 课程和“跟我做” |
| `gh.js` | 把记录存到私有仓库 |
| `sw.js` | 没网时也能打开 |
| `data/` | 历史小时线，来自币安公开数据（data.binance.vision） |
