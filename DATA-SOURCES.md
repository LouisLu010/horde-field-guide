# 数据来源与署名

本项目为给家人使用的非商业任务查阅工具。以下记录公开资料的来源与上游说明，游戏内容版权仍归原权利人所有。

## 无限图鉴

- 名称：无限图鉴 wuxianwow.com（原页面亦称无限百科）。
- 任务页：`https://wuxianwow.com/quest/{id}`。
- 本次同步：2026-11-29；版本 `1.60.1.71139`。
- 公开结构化来源：`https://wuxianwow.com/data/quests.json`、`https://wuxianwow.com/data/quests_tmp.json`、`https://wuxianwow.com/data/atlas.json`。
- 版权说明：`https://wuxianwow.com/legal`。引用与转载注明来源并附页面链接，请勿整站镜像或商用。
- 本项目仅保留任务查阅需要的目标、接取条件、关联 ID 和地点事实；不复制该站界面、攻略文章、剧情描述和整站服务。任务目标由游戏客户端／服务器缓存提供。生成步骤经过本项目规则改写，未游戏实测。

## 地点及接取条件的上游来源

以下署名与许可信息保留自本次源数据的 `_meta`。它们是混合来源，不把第三方参考位置视为本站实测；每个地点保留其 `source`。

- QuestieDB（Questie 团队）：`https://github.com/Questie/QuestieDB`，GPL-3.0。提供经典任务、NPC、物件与地图位置参考。源数据说明坐标由 QuestieDB 换算至无限服地图；本项目筛选字段、转换为地图百分比并保留缺失值。
- Polestar／Polestar forever-db（fitzforge）：`https://github.com/fitzforge/polestar`，数据表及更正按 GPL-3.0，更正说明与出处按 CC BY 4.0。提供接取人、条件及关系更正；部分任务被上游标记为已替换或未开放，本项目保留对应提醒。其引用来源包括 EG Link、CMaNGOS classic-db、VMaNGOS／pfQuest、ForeverTDB、QuestieDB 与客户端数据。
- 本项目另直接使用 Polestar forever-db `2026.11.2`，提交 `07a8b86bafd0228eccc40b2df7a8fd85062d4adc`，客户端版本 `1.60.1.70888`。读取 `quest`、`quest_start`、`quest_end`、`npc`、`object`、`spawn`、`ui_map` 数据表，按 GPL-3.0 保留来源；`mechanic` 类型事实按 CC BY 4.0，中文操作提示由本站编写。只补主来源缺失字段，部分英文名称通过已知 ID 对应中文名，坐标从世界坐标转换为地图百分比。`polestar-data` 来源在详情中标为较旧版本补充数据，不能冒充当前实测。生成转换代码位于 `scripts/supplement.ts`，固定来源文件及 SHA-256 在快照中，原始文件可由同步命令重新取得。
- RestedXP Guides：`https://github.com/RestedXP/RXPGuides`，CC BY-NC-SA 4.0。上游只抽取免费 Forever 简体中文指南的 NPC、接交任务与目标地点事实，不复制指南原文。本项目含 `rxp` 来源的事实转换仍按署名、非商业与相同方式共享要求保留。
- EG Link：`https://github.com/JIVESCORP/eg-link-output-wowf`。Data from Efficient Games (`https://efficient.games`), licensed under CC BY 4.0。本项目及上游对字段做了筛选、名称对应和坐标转换。
- 客户端标记（`poi`）、社区游戏实测（`ingame`）及骑术训练师补充（`riding_questie`、`riding_eglink`）按其来源显示。社区实测不表示本项目亲自实测。

许可说明：GPL-3.0 `https://www.gnu.org/licenses/gpl-3.0.html`；CC BY 4.0 `https://creativecommons.org/licenses/by/4.0/`；CC BY-NC-SA 4.0 `https://creativecommons.org/licenses/by-nc-sa/4.0/`。各来源数据遵守各自许可，不将整个混合数据集重新声称为单一原创许可；数据来源及变更方式保存在此文档与快照中。

## 图像与字体

地图和首页游戏画面版权归 Blizzard Entertainment。字体 Noto Serif SC 的授权为 SIL Open Font License，见 `public/fonts/OFL.txt`。本地地图来源与首页图片出处见 README。
