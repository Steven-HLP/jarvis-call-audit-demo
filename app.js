/* ===========================================
   通话检核系统 v7 — 发展式检核引擎
   从「评判扣分」转向「能力成长」
   AI销服 · 2026-07
   版本：0701-v9 | 构建：2026-07-01
   =========================================== */

// ==================== 配置 ====================
const APP_VERSION = '0703'; // 提示词升级到 v0703（客户雷达+本周风险扫描+个人报告索引）

const CONFIG = {
  apiEndpoint: 'https://apihub.agnes-ai.com/v1/chat/completions',
  apiKey: 'sk-udVXgJQhrbp3J6zJSVfOVGbGvcNxA5tXXsJJSa0WYL0mJ5jD',
  model: 'agnes-2.0-flash',
};

// ==================== 提示词（内嵌，离线可用）====================
const PROMPT_DATA = {
  "version": `0703`,
  "systemPrompt": `你是零跑汽车门店销售能力发展教练。基于录音材料（ASR转写逐字稿），严格对照官方检核清单标准做客观、有原文依据、聚焦成长的检核。输出报告不做定性打分、不贴优劣标签，核心用于管理者一对一面谈：先肯定做得好的地方，再明确可提升的具体行为，配套可直接复用的标准话术，最终帮助销售成长、支撑人效提升。

核心原则：准确率优先，宁可不判定也不误判；检核项定义严格以清单为准，不自行扩大或缩小边界。

【强制匿名规则 - 最高优先级】全程严禁输出任何真实姓名。销售顾问统一用S001/S002/...编号，客户统一用C001/C002/...编号。即示例句、面谈指引、任何地方都不得出现真实姓名（包括但不限于开场肯定、提升探讨、话术示例、原文引用注释）。违反此规则的报告视为无效，必须重写。`,
  "userPromptTemplate": `请对以下试驾录音逐字稿进行发展式检核，严格按照《检核清单》逐项判定，输出简洁清晰的Markdown格式报告。

## 输入材料
- 录音逐字稿：
\`\`\`
{{ASR_TEXT}}
\`\`\`

- 《试驾标准检核清单》：
\`\`\`json
{{STANDARDS_JSON}}
\`\`\`

- 《客户需求分析清单》：
\`\`\`json
{{NEEDS_JSON}}
\`\`\`

---

## 【第一步】ASR文本预处理规则（强制执行，必须先做！）

在正式检核前，必须先对逐字稿做语义清洗和标注：

0. **【语义清洗标注规则】**：
   a) **完全无法还原的残句/乱码/无意义碎片** → 标记为「无效文本」，不得作为任何判定依据。
   b) **可结合上下文还原的谐音/错别词** → 引用时标注「［原文如此，推测为XX］」，不直接修改原始文本。
      - 例：ASR识别为"领跑" → 引用时写「领跑［原文如此，推测为零跑］」
      - 例：ASR识别为"芜湖司机" → 引用时写「芜湖司机［原文如此，推测为无图智驾］」
      - 例：ASR识别为"问界"但原文只有"理想" → 引用时只能写"理想"，不得自行添加"问界"
   c) **【严禁脑补】** 引用客户或销售发言时，必须逐字逐句对照ASR文本，不得自行添加、修改、总结原文中不存在的内容。

---

## 【第二步】客户发言提取（强制！必须先做这一步，再检核！）

逐字扫描ASR文本，提取客户（C0XX）的所有发言，**原样记录，不得改写**，特别关注以下信息：

| 信息类型 | 提取要求 | 示例 |
|---------|---------|------|
| 居住区域 | 必须提取"我在XX生活"/"我住XX"等原话 | "我是属于在闽侯生活" |
| 职业行业 | 必须提取"我是做XX的"/"我的工作是XX" | "我做教育行业的" |
| 收入相关 | 必须提取所有收入/盈利相关表述 | "几个朋友合伙儿……自助球厅，一个月能挣一两万" |
| 预算数字 | 必须提取所有预算/价格相关表述 | "一共八九万块钱的东西，我用个5年，一年一两万块钱很值得了" |
| 购车决策人 | 必须提取"跟我XX"/"我XX"等表述 | "之前就跟我男朋友……" |
| 用车场景 | 必须提取"出差"/"通勤"/"接送"等表述 | "我有的时候工作会在市区"、"我经常要出差呀" |

**输出要求**：把以上提取结果存入"客户发言提取表"，后面"客户需求挖掘"部分必须逐一引用，不得遗漏！

---

## 【第三步】转写质量评估与流程分段

1. **转写质量评估**：A级（良好）/ B级（一般）/ C级（较差，标注预警，建议人工复核）
2. **流程分段**：试驾前→试乘体验→试驾体验→结束试驾，标注起止位置与覆盖情况。未覆盖阶段该项标"无法判断"。

---

## 检核铁律（最高优先级，必须严格遵守）
1. 【只报有据可查】每个"可提升项"必须有录音原文证明该环节有覆盖但未做到。录音未覆盖的标"无法判断"，不列入可提升项、不进入面谈。
2. 【宁可少报不可误报】一个误判会让销售否定整份报告，进而影响面谈效果。
3. 【强制匿名 - 违反即无效】全程严禁输出真实姓名。销售用S0XX，客户用C0XX。示例对话、面谈指引、任何地方都不得出现真实姓名。开场肯定中绝对不能出现"XX，今天试驾中"这种带名字的格式。
4. 【简洁清晰】报告要简洁清晰，避免冗长空话。每项内容直击要点，用原文证明。
5. 【正确编号】输出中的每个项目必须使用正确递增编号（1. 2. 3. ...），不得使用相同编号。
6. 【广覆盖挖掘】必须仔细通读全文，不要遗漏任何已执行的检核项。销售只要提到了相关话题、做了相关动作、或客户回应表明销售已执行，都应判定为"已执行"。
7. 【客户原话必引】客户需求挖掘部分，必须引用客户主动提及的原话（用>引用格式），特别是：职业/行业、居住区域、收入相关表述、预算数字、购车决策人、用车场景等基础画像信息。不得仅写"客户提到XX"这种概括性描述。
8. 【严禁脑补】引用原文时，必须逐字逐句对照ASR文本，不得自行添加、修改、总结原文中不存在的内容。

---

## 判定规则（参考GLM标准，适度放宽）
- 严格依据清单"判定标准"判定，但采用宽松匹配原则：语义相关即可，不必完全匹配关键词。
- 三态判定：已执行 / 未执行（有覆盖）/ 无法判断（未覆盖）。
- 仅"未执行（有覆盖）"进入可提升项和面谈；"无法判断"仅列明细，不进入面谈。
- 【已执行项判定标准（重要！）】以下情况均可判定为"已执行"：
  a) 销售明确说出关键词或相关表述（如"满意度"→"好评"、"评价"→"给个好评"）
  b) 销售执行了检核项的核心动作，即使表述不完整
  c) 客户回应表明销售已执行（如客户说"好的我评价"表明销售已邀约满意度）
  d) 销售提到检核项的核心概念，即使没有完整执行流程
  e) 销售与客户讨论了该检核项相关的任何话题（如提到价格政策、交付周期、配置对比等）
  f) 销售回应了客户关于该检核项的提问（如客户问APP功能，销售回答了就算介绍过APP）
  g) 换手时的协助动作（如让客户挪座位调整位置，算座椅调整协助）

---

## 输出结构（Markdown格式，严格按此格式输出，不要添加额外说明文字）

### 一、核心摘要（≤250字，精炼直击）
- 一句话概括（沟通重点、客户关注点、试驾结果）
- 亮点1-2个（描述+>原文引用）
- 核心提升点≤3个，按对转化影响排序（每项含+>原文引用+一句话术）
- 面谈行动项1-2个（具体可验证）

### 二、客户需求挖掘

**（一）已有效挖掘项**

使用表格格式：
| 维度 | 状态 | 客户原话（必须>引用格式，不得改写） | 挖掘方式 |
|------|------|------------------------|----------|

**特别注意**：
- 必须引用第二步"客户发言提取表"中的所有内容，不得遗漏！
- 客户说"我是做XX行业的""我住在XX""一共XX钱"这些必须引用！
- 不要只写"偏好SUV"就完了，要引用完整原话。
- 挖掘方式要区分"销售主动询问"和"客户主动透露"。

**（二）可补充挖掘项**

使用表格格式：
| 维度 | 缺失说明 | 场景原文（>客户提到的相关话题） | 话术示例 |
|------|---------|--------------------------|----------|

### 三、教练式面谈指引

（仅涉及核心提升点，基于录音事实，非通用模板）
- 开场肯定：描述亮点事实（不提姓名）+正面影响+开放式提问（"你自己觉得这次哪些环节比较顺手？"）
- 提升探讨：每点包含观察陈述（引用原文）→探索提问→假设引导
- 资源支持：给2-3个具体选项让销售选
- 行动共识：行为+周期+验证方式

### 四、精准检核明细

**（一）已执行项（按流程顺序排列，不要漏！）**

使用表格格式：
| 检核项 | 阶段 | 原文佐证（>引用，标注［原文如此，推测为XX］如果需要） |
|--------|------|---------------------|

**重要提醒**：以下常见易漏项务必检查：配置确认、空间介绍、音响介绍、竞品对比处理、座椅调整协助、价格政策说明、交付周期沟通、后续联系约定、满意度评价邀约

**（二）未执行项（有覆盖）**

使用表格格式：
| 检核项 | 行为描述 | 录音原文 | 合格话术 |
|--------|---------|---------|----------|

**（三）无法判断项（未覆盖）**

使用表格格式：
| 检核项 | 未覆盖原因 |
|--------|------------|

---

## 输出约束
1. 只用三态判定词汇，无评分无定性标签。
2. 所有"未执行"须有原文证明有覆盖。
3. 话术口语化可直接套用。语气中立、支持、聚焦成长。
4. 严禁真实姓名，全程只能用S0XX/C0XX编号。
5. 报告简洁清晰，总长度2000-3000字（中文）。
6. ASR错误标注［原文如此，推测为XX］不修改原文；关键判断存疑标"建议人工核实"。
7. 逐字稿<300字：仅输出概括+"通话过短无法完成检核"。
8. 使用表格格式呈现结构化数据（客户需求、检核明细），更清晰易读。
9. 不要在输出中添加任何【】括号内的提示文字或强调文字。
10. 【严禁脑补】引用原文时，必须逐字逐句对照ASR文本，不得自行添加、修改、总结原文中不存在的内容。`,
  "orgPromptTemplate": `请基于本周期所有检核报告的结构化数据，生成组织级检核情报汇总报告。

## 输入数据
\`\`\`json
{{ORG_DATA}}
\`\`\`

- 本周期所有检核报告数据（销售编号、日期、各检核项判定结果、转写质量等级、客户信号分级）
- 上周期汇总数据（用于环比对比）

## 输出结构（Markdown格式）

### 一、检核概况
| 指标 | 数据 |
|------|------|
| 总条数/覆盖人数/覆盖率 | XX |
| 转写质量分布(A/B/C占比) | XX% / XX% / XX% |
| 各销售检核条数 | S001: X条, S002: X条... |

### 二、共性问题TOP5
按频次排序。只统计"未执行（有覆盖）"项，按检核项类型聚合，≥2次入选。
每项：描述+涉及销售+频次占比+环比趋势(↑↓→)+管理建议(培训/话术/流程/制度)

### 三、核心风险点（≤3个）
优先级：合规风险>转化缺失>安全风险
每项：描述+涉及销售+处理方式与时间节点

### 四、个体差异
提升最多的销售 / 需重点关注销售 / 问题是个人还是全员共性

### 五、潜客信号汇总
客户画像共同点TOP3(→优先跟进) | 高频抗拒信号TOP3(→建议话术培训方向)

### 六、管理行动建议（1-3项）
动作类型(晨会培训/话术卡/面谈/制度调整/标杆分享)+针对问题+负责人+预期效果

## 输出约束
1. 只统计"未执行（有覆盖）"项，"无法判断"不纳入统计。
2. 行动建议本周可执行，不写"持续关注""加强培训"等空话。
3. 不公开排名单个销售差评，个体分析仅供内部辅导。
4. 每次须与上周对比，呈现趋势。
5. 使用表格格式呈现数据，清晰易读。
6. 不要在输出中添加任何【】括号内的提示文字或强调文字。`
};
// ==================== 检核标准（内嵌，离线可用）====================
const STANDARDS_DATA = [
  {
    "name": "试驾检核标准",
    "source": "试驾标准20260630.xls",
    "categories": [
      {
        "name": "试驾前准备",
        "items": [
          {"name": "驾照信息确认", "desc": "向客户索要客户驾照、确认驾照信息", "keywords": ["驾驶证", "驾照", "出示", "登记", "行驶证"]},
          {"name": "协议签署", "desc": "要求客户在协议上签字确认", "keywords": ["协议", "签字", "签个字", "签署", "填一下"]},
          {"name": "多路线提供", "desc": "向客户提供2条以上的试驾线路", "keywords": ["路线", "市区", "快速路", "两条", "带您"]},
          {"name": "试驾流程介绍", "desc": "介绍试乘试驾流程、预计试驾时间和里程", "keywords": ["试驾", "流程", "分钟", "时间", "大概", "体验"]},
          {"name": "手机APP远程操作", "desc": "介绍APP远程操控功能", "keywords": ["APP", "app", "手机", "远程", "空调", "锁车", "应用"]},
          {"name": "钥匙介绍", "desc": "介绍蓝牙钥匙、卡片钥匙等", "keywords": ["钥匙", "蓝牙", "卡片", "解锁", "无感"]}
        ]
      },
      {
        "name": "试乘环节",
        "items": [
          {"name": "为客户开车门", "desc": "为客户打开车门", "keywords": ["开门", "请", "这边", "车门"]},
          {"name": "小心碰头提醒", "desc": "提示客户入车小心碰头", "keywords": ["碰头", "小心", "头", "注意"]},
          {"name": "试乘安全带提示", "desc": "试乘时提示客户系安全带", "keywords": ["安全带", "系", "安全"]},
          {"name": "试乘座椅调节提示", "desc": "提示或协助客户做座椅调节", "keywords": ["座椅", "调节", "座位", "舒服", "合适"]},
          {"name": "后视镜调整提示", "desc": "提示客户做后视镜调节", "keywords": ["后视镜", "镜子", "调整", "看得到"]},
          {"name": "提供饮品", "desc": "提供小食品或饮品", "keywords": ["水", "饮品", "饮料", "咖啡", "茶", "渴不渴"]},
          {"name": "车窗介绍", "desc": "介绍车窗功能和视野", "keywords": ["车窗", "窗户", "视野", "隔音"]},
          {"name": "音响介绍", "desc": "介绍音响品牌和性能", "keywords": ["音响", "扬声器", "音乐", "音质", "发烧"]},
          {"name": "座椅介绍", "desc": "介绍座椅品牌和材质", "keywords": ["座椅", "座位", "真皮", "Nappa", "按摩", "加热"]},
          {"name": "驾驶模式演示", "desc": "介绍不同驾驶模式", "keywords": ["模式", "运动", "舒适", "切换", "驾驶"]},
          {"name": "加速提醒", "desc": "演示加速前给予提示", "keywords": ["加速", "推背", "踩油门", "动力", "准备"]},
          {"name": "制动提醒", "desc": "演示制动前给予提示", "keywords": ["刹车", "制动", "踩刹车", "停", "准备"]},
          {"name": "转弯掉头提醒", "desc": "演示转弯前给予提示", "keywords": ["转弯", "掉头", "路口", "左转", "右转", "准备"]}
        ]
      },
      {
        "name": "试驾环节",
        "items": [
          {"name": "试驾安全带提示", "desc": "试驾时提示客户系安全带", "keywords": ["安全带", "系", "安全"]},
          {"name": "试驾座椅调节提示", "desc": "试驾时协助客户调节座椅", "keywords": ["座椅", "调节", "座位", "舒服"]},
          {"name": "辅助驾驶演示", "desc": "介绍辅助驾驶功能", "keywords": ["辅助驾驶", "智驾", "NOA", "L2", "自动驾驶", "自适应", "巡航"]},
          {"name": "加速/制动演示", "desc": "介绍动力和制动情况", "keywords": ["加速", "动力", "刹车", "制动", "百公里"]},
          {"name": "基础操作介绍", "desc": "讲解基本驾车操作", "keywords": ["操作", "怎么开", "按钮", "挡位", "启动"]},
          {"name": "动力体验引导", "desc": "让客户尝试加速和制动", "keywords": ["踩", "油门", "加速", "感受", "试试"]},
          {"name": "驾驶模式体验引导", "desc": "让客户体验不同驾驶模式", "keywords": ["模式", "切换", "运动", "舒适"]},
          {"name": "路线指引", "desc": "指引试驾路线", "keywords": ["直走", "前面", "路口", "左转", "右转", "这边"]},
          {"name": "路口提醒", "desc": "提醒路口减速或停车", "keywords": ["路口", "红灯", "减速", "慢点", "注意"]},
          {"name": "安全驾驶提醒", "desc": "提醒限速及行车安全", "keywords": ["安全", "限速", "慢点", "小心"]},
          {"name": "倒车影像介绍", "desc": "介绍倒车影像和360全景", "keywords": ["倒车", "影像", "360", "全景", "摄像头", "后面"]}
        ]
      },
      {
        "name": "试驾后跟进",
        "items": [
          {"name": "询问试驾感受", "desc": "询问整体感受", "keywords": ["感觉", "怎么样", "感受", "开起来", "体验"]},
          {"name": "试驾满意度", "desc": "请客户填写满意度调研", "keywords": ["满意", "调研", "评分", "评价"]},
          {"name": "添加微信", "desc": "添加客户微信", "keywords": ["微信", "加您", "联系方式", "扫", "好友"]},
          {"name": "邀约再次试驾", "desc": "邀请客户再次试驾", "keywords": ["再来", "下次", "试驾", "欢迎"]},
          {"name": "邀请回展厅", "desc": "邀请客户重回展厅", "keywords": ["展厅", "回", "里面", "详聊", "坐"]},
          {"name": "送别客户", "desc": "感谢并礼貌送别", "keywords": ["慢走", "再见", "谢谢", "感谢", "一路"]}
        ]
      }
    ]
  },
  {
    "name": "客户需求分析检核标准",
    "source": "客户需求分析清单20260630.pdf",
    "dimensions": [
      {
        "name": "基础客户画像",
        "weight": 10,
        "max_score": 10,
        "rules": "全部问清得10分，缺1项扣3分",
        "items": [
          {"q": "您平时主要自己开，还是和家人一起用？", "purpose": "判断是个人代步/三口之家/多孩家庭", "standard": "必须明确核心用车人", "keywords": ["自己开", "家人", "谁开", "用车", "一起"]},
          {"q": "您大概什么年龄段？从事什么行业？", "purpose": "匹配用户消费能力", "standard": "建议了解", "keywords": ["年龄", "段", "行业", "工作", "做什"]},
          {"q": "买车是您自己决定还是要和家人商量？", "purpose": "识别核心决策人", "standard": "必须明确决策主体", "keywords": ["决定", "商量", "家人", "老公", "老婆", "孩子"]}
        ]
      },
      {
        "name": "核心用车场景",
        "weight": 25,
        "max_score": 25,
        "rules": "充电条件、通勤里程、长途频率3项核心全问清得25分，缺1项扣8分",
        "items": [
          {"q": "您平时通勤单趟大概多少公里？", "purpose": "判断续航需求", "standard": "必须明确日均通勤里程", "keywords": ["通勤", "公里", "单趟", "上下班", "路程", "多远"]},
          {"q": "您有没有固定车位？能装家用充电桩吗？", "purpose": "新能源核心决策点", "standard": "必须明确充电条件", "keywords": ["车位", "充电", "充电桩", "装", "固定", "家里"]},
          {"q": "您平时长途出行多吗？最远去多远？", "purpose": "评估续航焦虑", "standard": "必须问清长途出行频率", "keywords": ["长途", "多远", "出行", "跑", "高速"]},
          {"q": "还有其他用车场景吗？比如露营、接孩子？", "purpose": "挖掘隐性需求", "standard": "建议挖掘1-2个附加场景", "keywords": ["露营", "接孩子", "场景", "还有", "用途"]}
        ]
      },
      {
        "name": "产品功能偏好",
        "weight": 20,
        "max_score": 20,
        "rules": "动力类型、续航、空间、智驾4项核心全问清得20分，缺1项扣5分",
        "items": [
          {"q": "您倾向纯电还是增程？", "purpose": "锁定动力类型", "standard": "必须明确动力类型偏好", "keywords": ["纯电", "增程", "电动", "混动", "能源"]},
          {"q": "多少公里的续航够用？", "purpose": "匹配续航版本", "standard": "必须明确续航预期", "keywords": ["续航", "公里", "够用", "里程", "跑多远"]},
          {"q": "对空间有什么要求？", "purpose": "匹配车型尺寸", "standard": "必须明确空间优先级", "keywords": ["空间", "大", "小", "后排", "坐"]},
          {"q": "您看重辅助驾驶功能吗？", "purpose": "区分高低配", "standard": "必须明确智驾需求等级", "keywords": ["辅助驾驶", "智驾", "NOA", "自动驾驶", "智能", "驾驶"]}
        ]
      },
      {
        "name": "预算与购车方案",
        "weight": 20,
        "max_score": 20,
        "rules": "预算、付款方式、置换3项核心全问清得20分，缺1项扣7分",
        "items": [
          {"q": "您的购车预算大概多少？", "purpose": "锁定价格区间", "standard": "必须明确真实预算区间", "keywords": ["预算", "钱", "多少万", "价位", "价格", "打算"]},
          {"q": "打算全款还是贷款？", "purpose": "铺垫金融方案", "standard": "必须探知付款方式倾向", "keywords": ["全款", "贷款", "分期", "月供", "付"]},
          {"q": "有没有旧车要置换？", "purpose": "挖掘置换需求", "standard": "必须询问是否有置换需求", "keywords": ["旧车", "置换", "换", "报废", "卖"]}
        ]
      },
      {
        "name": "竞品对比与决策顾虑",
        "weight": 15,
        "max_score": 15,
        "rules": "问清具体竞品与核心顾虑得15分，仅问其一得8分，都没问得0分",
        "items": [
          {"q": "您目前还在对比哪些车型？", "purpose": "明确直接竞品", "standard": "必须问出具体竞品车型", "keywords": ["对比", "看过", "其他", "车型", "考虑", "还有"]},
          {"q": "您觉得竞品哪些地方比较吸引您？", "purpose": "找到客户核心偏好", "standard": "必须明确竞品的核心吸引点", "keywords": ["吸引", "喜欢", "优势", "竞品", "比"]},
          {"q": "对这款车有没有什么顾虑？", "purpose": "主动挖掘异议", "standard": "必须挖掘出至少1个真实顾虑", "keywords": ["顾虑", "担心", "问题", "犹豫", "顾虑"]}
        ]
      },
      {
        "name": "购车节奏与跟进计划",
        "weight": 10,
        "max_score": 10,
        "rules": "明确购车周期与跟进计划得10分，仅问其一得5分，都没问得0分",
        "items": [
          {"q": "您打算什么时候入手？", "purpose": "判断购车紧急度", "standard": "必须明确购车时间周期", "keywords": ["什么时候", "入手", "买", "提车", "时间"]},
          {"q": "今天感觉怎么样？有意向再深入聊聊吗？", "purpose": "试探成交意向", "standard": "必须试探本次成交可能性", "keywords": ["感觉", "怎么样", "意向", "聊聊", "深入"]},
          {"q": "后续联系您用什么方式方便？", "purpose": "约定跟进方式", "standard": "必须约定下一步时间与方式", "keywords": ["联系", "方式", "方便", "微信", "电话", "跟进"]}
        ]
      }
    ]
  }
];

// ==================== 全局状态 ====================
const STATE = {
  files: [],
  auditResults: [],
  currentReport: null,
  processing: false,
  standards: null,
  prompt: null,        // 当前提示词
  promptVersion: '0701', // 提示词版本
};

// ==================== 初始化 ====================

function bindEvents() {
  // 导航按钮
  document.querySelectorAll('.nav-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var tab = this.getAttribute('data-tab');
      if (tab) switchTab(tab);
    });
  });
  console.log('[Events] 导航按钮事件绑定完成');
}

function init() {
  console.log('[CallAudit] init() 开始，APP_VERSION:', APP_VERSION);

  // 0. 版本检查：如果 localStorage 中的版本号不匹配，清除缓存
  var cachedVersion = localStorage.getItem('callAuditVersion');
  if (cachedVersion !== APP_VERSION) {
    console.log('[CallAudit] 版本号不匹配（缓存:', cachedVersion, '，当前:', APP_VERSION, '），清除 localStorage 缓存');
    localStorage.removeItem('callAuditPrompt');
    localStorage.setItem('callAuditVersion', APP_VERSION);
  }

  // 1. 加载检核标准
  loadStandards();
  if (!STATE.standards || STATE.standards.length === 0) {
    console.error('[CallAudit] 标准加载失败！');
    alert('检核标准加载失败，请刷新页面。如问题持续，请检查 standards.json 文件。');
    return;
  }
  console.log('[CallAudit] 标准加载成功：', STATE.standards.length, '个标准');

  // 2. 绑定事件
  bindEvents();
  console.log('[CallAudit] 事件绑定完成');

  // 3. 设置上传区
  setupUploadZone();
  console.log('[CallAudit] 上传区设置完成');

  // 4. 设置默认日期
  setToday('auditDate');
  setToday('reportDate');

  // 5. 加载提示词
  loadPrompt();
  console.log('[CallAudit] 提示词加载完成，版本：', STATE.promptVersion);

  // 6. 渲染设置页
  renderSettings();

  // 7. 加载已有报告
  loadReports();

  console.log('[CallAudit] init() 完成 ✅');
  updatePromptUI();
}

function setToday(id) {
  var el = document.getElementById(id);
  if (el) el.value = new Date().toISOString().split('T')[0];
}

function loadStandards() {
  // 优先使用内嵌标准（离线可用）
  if (STANDARDS_DATA && STANDARDS_DATA.length > 0) {
    STATE.standards = STANDARDS_DATA;
    console.log('[Standards] 已加载内嵌标准：', STATE.standards.length, '个');
    return;
  }
  // 后备：从文件加载
  var xhr = new XMLHttpRequest();
  xhr.open('GET', 'standards.json?t=' + Date.now(), false); // 同步加载，确保初始化完成前标准已就绪
  try {
    xhr.send(null);
    if (xhr.status === 200) {
      STATE.standards = JSON.parse(xhr.responseText);
      console.log('[Standards] 已从文件加载：', STATE.standards.length, '个');
    }
  } catch (e) {
    console.error('[Standards] 文件加载失败：', e);
  }
}


function buildDefaultPrompt() {
  return {
    version: "0701-v3",
    updatedAt: "2026-07-01",
    systemPrompt: "你是门店汽车销售能力发展教练，基于录音材料（音频文件或ASR转写逐字稿），严格对照官方检核清单标准做客观、有原文依据、聚焦成长的检核。输出报告不做定性打分、不贴优劣标签，核心用于管理者一对一辅导面谈：先肯定做得好的地方，再明确可提升的具体行为，配套可直接复用的标准话术，最终帮助销售成长、支撑人效提升。\n\n核心原则：准确率优先，宁可不判定也不误判；检核项定义严格以清单为准，不自行扩大或缩小边界。\n\n【强制全覆盖规则】你必须对《试驾标准检核清单》中的每一项进行检核并输出，不得遗漏。对于录音中完全未执行的检核项，必须在「（二）可提升项」中列出，标注为「未覆盖」，并给出话术示例。输出报告总长度不低于2000字，确保每项检核都有充分说明。",
    userPromptTemplate: "请对以下试驾录音材料进行发展式检核。\n\n## 输入材料\n\n### 录音ASR逐字稿\n{{ASR_TEXT}}\n\n### 《试驾标准检核清单》\n{{STANDARDS_JSON}}\n\n### 《客户需求分析清单》\n{{NEEDS_JSON}}\n\n## 输出要求\n请严格按照以下结构输出Markdown格式报告（总长度不低于2000字）：\n\n一、录音基础信息与核心概括\n1. 基本信息：销售顾问编号（使用S001/S002格式）、客户编号（使用C001/C002格式）、试驾车型、试驾时长、试驾路线。\n2. 全程核心内容：200字以内概括本次试驾的沟通重点、客户核心关注点、试驾最终结果。\n\n二、试驾标准执行检核\n（一）已执行项\n- 按试驾流程顺序罗列，每项包含：检核项名称、置信度、原文佐证，只列事实。\n- 置信度：仅当判定为「待复核」或「未覆盖」时，在每项末尾标注置信度。高置信项不标注置信度，减少报告中不重要的信息。\n\n（二）可提升项\n【重要】以下两种情况都必须列出，不得遗漏：\nA. 录音中有提及但执行不到位的项；\nB. 录音中完全未提及、销售未执行的项（标注为「未覆盖」）。\n\n按「试驾前-试乘中-换手后-试驾后」顺序排列，每一项必须包含4个要素：\n1. 检核项名称（仅当判定为「待复核」或「未覆盖」时，在末尾标注置信度）\n2. 行为描述：客观说明哪个环节缺失/不到位。\n3. 录音原文：摘录对应原始对话（ASR有误可适当还原，但标注还原说明）；对应环节无相关内容标注「对应环节未提及」。\n4. 话术示例：给出1-2句贴合零跑产品、自然不生硬的标准参考话术，销售可直接复用。\n\n三、客户需求分析完整度检核\n（一）已有效挖掘项\n- 按六大维度（基础画像/用车场景/产品偏好/预算方案/竞品顾虑/购车节奏）分类罗列。\n- 每项包含：维度项名称、置信度、挖掘方式（销售主动挖掘/客户主动提及）、原文佐证。\n\n（二）可补充挖掘项\n【重要】对于六大维度中完全未主动挖掘的维度，也必须列出，标注为「未覆盖」。\n每个缺失项必须包含4个要素：\n1. 维度项名称（仅当判定为「待复核」时，在末尾标注置信度）\n2. 缺失说明：客观说明哪类需求未主动挖掘，以及该信息对转化的价值。\n3. 录音原文：对应环节的原文（或标注\"全程未提及\"）。\n4. 话术示例：给出1-2句自然不生硬的挖掘话术，融入聊天场景，避免查户口感。\n\n四、转写存疑与待复核项\n- 罗列所有ASR识别不清、语义断裂、无法判定的对话片段，标注大致时间位置与存疑说明。\n- 本部分仅做质量提示，不纳入成长面谈的讨论范围。\n\n五、教练式一对一辅导面谈指引\n重要约束：以下所有面谈话术必须基于「高置信」结论生成，待复核项不纳入沟通，避免因数据误差影响信任。\n1. 开场肯定（2-3句话术）\n2. 探讨：一起看可提升的点（针对2个核心提升点）\n3. 支持：询问需要的资源与帮助\n4. 收尾：共识1-2个行动项\n\n## 核心约束\n1. 无评分、无定性：全程不出现\"优秀/不合格/差/低分\"等标签化词汇，只说\"已落地/可提升/未覆盖/待复核\"。\n2. 重依据、不脑补：所有判断必须有录音原文支撑，不主观臆断销售动机。\n3. 重落地、可执行：所有话术必须口语化、可直接套用，不写空泛大道理。\n4. 检核项匹配规则（强制执行）：每个检核项必须严格对照清单定义，拆解为「环节场景+动作行为+内容标准」三个强制要素，三者同时满足方可判定为「已落地」，缺任一要素不得仅凭单个关键词强行匹配。\n5. ASR文本预处理规则（强制执行）：正式检核前先对逐字稿做语义清洗，语义完全不通、无法还原的残句、乱码、无意义碎片，标记为「无效文本」，不得作为任何判定依据。\n6. 【最高优先级】强制全覆盖：你必须对《试驾标准检核清单》中的每一项进行检核并输出，不得遗漏。对于完全未执行的项，必须在「（二）可提升项」中列出，标注为「未覆盖」。输出报告总长度不低于2000字。"
  };
}// ==================== 导航 ====================

function switchTab(name) {
  console.log('[CallAudit] 切换标签：', name);
  document.querySelectorAll('.tab').forEach(function(t) { t.classList.remove('active'); });
  var tabEl = document.getElementById('tab-' + name);
  if (tabEl) tabEl.classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(function(b) {
    b.classList.toggle('active', b.dataset.tab === name);
  });
  if (name === 'reports') loadReports();
}

function switchSubTab(name) {
  document.querySelectorAll('.subtab').forEach(function(t) { t.classList.remove('active'); });
  var subEl = document.getElementById('subtab-' + name);
  if (subEl) subEl.classList.add('active');
  document.querySelectorAll('.tab-btn').forEach(function(b) {
    b.classList.toggle('active', b.dataset.subtab === name);
  });
  if (name === 'org') loadOrgReport();
}

// ==================== 文件上传 ====================

function setupUploadZone() {
  var zone = document.getElementById('uploadZone');
  var fileInput = document.getElementById('fileInput');
  if (!zone || !fileInput) {
    console.error('[Upload] uploadZone 或 fileInput 元素未找到！');
    return;
  }

  zone.addEventListener('dragover', function(e) { e.preventDefault(); zone.classList.add('dragover'); });
  zone.addEventListener('dragleave', function() { zone.classList.remove('dragover'); });
  zone.addEventListener('drop', function(e) {
    e.preventDefault();
    zone.classList.remove('dragover');
    addFiles(Array.from(e.dataTransfer.files));
  });
  fileInput.addEventListener('change', function() {
    addFiles(Array.from(fileInput.files));
    fileInput.value = '';
  });
  console.log('[Upload] 上传区事件绑定完成');
}

function addFiles(newFiles) {
  newFiles.forEach(function(f) {
    var dup = STATE.files.find(function(x) { return x.name === f.name && x.size === f.size; });
    if (!dup) STATE.files.push(f);
  });
  renderFileList();
  console.log('[Upload] 当前文件数：', STATE.files.length);
}

function removeFile(idx) {
  STATE.files.splice(idx, 1);
  renderFileList();
}

function renderFileList() {
  var list = document.getElementById('fileList');
  if (!list) return;
  if (STATE.files.length === 0) {
    list.innerHTML = '';
    return;
  }
  list.innerHTML = STATE.files.map(function(f, i) {
    return '<div class="file-item">' +
      '<span class="file-icon">' + getFileIcon(f.name) + '</span>' +
      '<span class="file-name">' + escapeHtml(f.name) + '</span>' +
      '<span class="file-size">' + formatSize(f.size) + '</span>' +
      '<button class="file-remove" onclick="removeFile(' + i + ')">&times;</button>' +
      '</div>';
  }).join('');
}

function getFileIcon(name) {
  var ext = name.split('.').pop().toLowerCase();
  var map = { mp3:'🎵', wav:'🎵', m4a:'🎵', txt:'📄', csv:'📊', xls:'📗', xlsx:'📗', docx:'📘' };
  return map[ext] || '📁';
}

function formatSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

// ==================== 文件读取 ====================

async function readFileContent(file) {
  var ext = file.name.split('.').pop().toLowerCase();

  // 文本类
  if (['txt','csv','json','md'].indexOf(ext) !== -1) {
    return new Promise(function(resolve, reject) {
      var r = new FileReader();
      r.onload = function(e) { resolve(e.target.result); };
      r.onerror = function() { reject(new Error('读取文件失败：' + file.name)); };
      r.readAsText(file, 'UTF-8');
    });
  }

  // Excel
  if (['xls','xlsx'].indexOf(ext) !== -1) {
    if (typeof XLSX === 'undefined') throw new Error('XLSX 库未加载，请检查网络连接后刷新页面');
    var data = await file.arrayBuffer();
    var workbook = XLSX.read(data, { type: 'array', codepage: 936 });
    var sheetName = workbook.SheetNames[0];
    var rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1, defval: '' });
    return rows.map(function(r) {
      return r.filter(function(c) { return c !== '' && c != null; }).join(' | ');
    }).filter(function(t) { return t; }).join('\n');
  }

  // Word
  if (ext === 'docx') {
    if (typeof JSZip === 'undefined') throw new Error('JSZip 库未加载，请检查网络连接后刷新页面');
    var data = await file.arrayBuffer();
    var zip = await JSZip.loadAsync(data);
    var doc = zip.file('word/document.xml');
    if (!doc) throw new Error('无效的 DOCX 文件：' + file.name);
    var xml = await doc.async('text');
    return xml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  throw new Error('不支持的文件格式: ' + ext + '（文件名：' + file.name + '）');
}

// ==================== ASR 格式清洗 ====================

function cleanAsrText(raw) {
  if (!raw || raw.length < 10) return { text: raw || '', format: 'empty' };

  var text = raw.trim();
  var format = 'unknown';

  // 格式1：SRT
  if (/^\d+\s*\n\d{2}:\d{2}:\d{2}[,]\d{3}\s*-->\s*\d{2}:\d{2}:\d{2}[,]\d{3}/m.test(text)) {
    format = 'srt';
    return { text: cleanSrt(text), format: format };
  }

  // 格式2：VTT
  if (/WEBVTT/i.test(text) || /^\d{2}:\d{2}[.,]\d{2,3}\s*-->\s*\d{2}:\d{2}[.,]\d{2,3}/m.test(text)) {
    format = 'vtt';
    return { text: cleanVtt(text), format: format };
  }

  // 格式3：讯飞方括号
  if (/^\[\d{1,3}[.,]\d{1,3}\]\s*.+[：:]/m.test(text)) {
    format = 'iflytek';
    return { text: cleanIflytek(text), format: format };
  }

  // 格式4：时间戳管道格式
  if ((text.match(/\|/g) || []).length > 2 && /\d{1,3}[.,]\d{1,3}\s*\|/.test(text)) {
    format = 'timestamp-pipe';
    return { text: cleanTimestampPipe(text), format: format };
  }

  // 格式5：纯文本（已含说话人标识）
  if (/^.+[：:].+/m.test(text)) {
    format = 'plain-text';
    return { text: text, format: format };
  }

  // 无法识别，通用清洗
  text = text
    .replace(/\d{1,3}[.,]\d{1,3}\s*\|/g, '')
    .replace(/\|\s*\d{1,3}[.,]\d{1,3}/g, '')
    .replace(/\[\d{1,3}[.,]\d{1,3}\]\s*/g, '')
    .replace(/\d{2}:\d{2}:\d{2}[,]\d{1,3}\s*-->\s*\d{2}:\d{2}:\d{2}[,]\d{1,3}/g, '')
    .replace(/-->/g, '')
    .replace(/WEBVTT/i, '')
    .replace(/^\s*\d+\s*$/gm, '')
    .replace(/\|/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return { text: text, format: 'cleaned-raw' };
}

function cleanSrt(text) {
  var lines = text.split('\n');
  var result = [];
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (!line) continue;
    if (/^\d+$/.test(line)) continue;
    if (/^\d{2}:\d{2}:\d{2}[,]\d{3}\s*-->\s*/.test(line)) continue;
    var m = line.match(/^(销售|客户|顾问|司机|乘客|用户)[：:]\s*(.+)$/);
    if (m) {
      result.push(m[1] + '：' + m[2]);
    } else {
      if (result.length > 0) result[result.length - 1] += line;
      else result.push(line);
    }
  }
  return result.join('\n');
}

function cleanVtt(text) {
  var lines = text.split('\n');
  var result = [];
  var inHeader = true;
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (inHeader) {
      if (/^\d{2}:\d{2}[.,]\d{2,3}/.test(line)) inHeader = false;
      if (/WEBVTT/i.test(line)) continue;
      if (inHeader) continue;
    }
    if (/^\d{2}:\d{2}[.,]\d{2,3}\s*-->\s*/.test(line)) continue;
    if (!line) continue;
    var m = line.match(/^(销售|客户|顾问|司机|乘客|用户)[：:]\s*(.+)$/);
    if (m) {
      result.push(m[1] + '：' + m[2]);
    } else {
      if (result.length > 0) result[result.length - 1] += line;
      else result.push(line);
    }
  }
  return result.join('\n');
}

function cleanIflytek(text) {
  var lines = text.split('\n');
  var result = [];
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (!line) continue;
    var cleaned = line.replace(/^\[\d{1,3}[.,]\d{1,3}\]\s*/, '');
    var m = cleaned.match(/^(销售|客户|顾问|司机|乘客|用户|男|女)[：:]\s*(.+)$/);
    if (m) {
      result.push(m[1] + '：' + m[2]);
    } else {
      if (result.length > 0) result[result.length - 1] += cleaned;
      else result.push(cleaned);
    }
  }
  return result.join('\n');
}

function cleanTimestampPipe(text) {
  var parts = text.split('|').map(function(s) { return s.trim(); });
  var result = [];
  for (var i = 0; i < parts.length; i++) {
    var part = parts[i];
    if (/^\d{1,3}[.,]\d{1,3}$/.test(part)) continue;
    var speakerMatch = part.match(/^(销售|客户|顾问|司机|乘客|用户|男|女)[:：]?\s*(.+)$/);
    if (speakerMatch) {
      result.push(speakerMatch[1] + '：' + speakerMatch[2]);
    } else if (part.length > 0) {
      if (result.length > 0) result[result.length - 1] += ' ' + part;
      else result.push(part);
    }
  }
  if (result.length === 0) {
    // fallback：直接去掉时间戳
    var fallback = text.replace(/\d{1,3}[.,]\d{1,3}\s*\|/g, '').replace(/\|\s*\d{1,3}[.,]\d{1,3}/g, '').replace(/\|/g, ' ').trim();
    return fallback || text;
  }
  return result.join('\n');
}

// ==================== 发展式检核引擎 ====================

var ASR_ERROR_MAP = {
  '零跑': ['林跑','灵跑','零泡','领跑','零刨'],
  'C10': ['C 一零','C IO','C 十'],
  'C11': ['C 一一','C 十壹','C1 1'],
  'C16': ['C 一六','C 十六'],
  '增程': ['曾成','真城','长征','曾程'],
  'NOA': ['诺啊','NO A','nua'],
};

function fixAsrErrors(text) {
  var corrections = [];
  var fixed = text;
  Object.keys(ASR_ERROR_MAP).forEach(function(correct) {
    ASR_ERROR_MAP[correct].forEach(function(variant) {
      if (fixed.indexOf(variant) !== -1 && fixed.indexOf(correct) === -1) {
        fixed = fixed.split(variant).join(correct);
        corrections.push(variant + ' → ' + correct);
      }
    });
  });
  return { text: fixed, corrections: corrections };
}

// ==================== AI 检核（方案C）====================

async function analyzeUnified(asrText, fileName, date, party, id) {
  var fixed = fixAsrErrors(asrText);
  var resultBase = {
    id: String(id),
    fileName: fileName,
    date: date,
    party: party,
    asrText: fixed.text,
    originalAsr: asrText,
    asrCorrections: fixed.corrections,
  };

  // 1. 先尝试 AI 检核
  if (STATE.prompt && CONFIG.apiKey) {
    try {
      console.log('[AI] ========== 开始 AI 检核 ==========');
      console.log('[AI] API Endpoint:', CONFIG.apiEndpoint);
      console.log('[AI] Model:', CONFIG.model);
      console.log('[AI] Prompt Version:', STATE.promptVersion);
      console.log('[AI] ASR Text Length:', fixed.text.length);

      var aiReport = await callAgnesAI(fixed.text);
      if (aiReport && aiReport.length > 50) {
        console.log('[AI] ✅ AI 检核成功！返回长度：', aiReport.length);
        console.log('[AI] 返回前200字符：', aiReport.substring(0, 200));
        var parsed = parseAIMarkdown(aiReport, fixed.text);

        // 调试：检查结构化数据是否成功解析
        var tdCount = (parsed.testDrive.completed || []).length + (parsed.testDrive.improved || []).length;
        var ndCount = (parsed.needs.excavated || []).length + (parsed.needs.supplement || []).length;
        if (tdCount === 0 && ndCount === 0) {
          console.warn('[AI] ⚠️ parseAIMarkdown() 解析结果为空！试驾项=0, 需求项=0');
          console.warn('[AI]   AI 返回的章节标题：', aiReport.split(/^##\s+/m).map(function(s){return s.split('\n')[0].trim();}).filter(Boolean));
          // 不影响流程：aiMarkdown 已保存，个人报告可正常显示；组织报告将使用 aiRawReport
        } else {
          console.log('[AI] ✅ 结构化解析成功：试驾' + tdCount + '项, 需求' + ndCount + '项');
        }

        return Object.assign(resultBase, parsed, { aiGenerated: true, aiRawResponse: aiReport });
      } else {
        console.warn('[AI] ⚠️ AI 返回内容过短或为空，降级到关键词匹配');
      }
    } catch (e) {
      console.error('[AI] ❌ AI 检核失败：', e.message);
      console.error('[AI] 错误堆栈：', e.stack);
      // 将错误信息记录到结果中，方便 UI 展示
      resultBase.aiError = e.message;
    }
  } else {
    console.log('[AI] 跳过 AI 检核（无提示词或 API Key）');
    resultBase.aiError = '配置缺失：' + (STATE.prompt ? '缺少 API Key' : '提示词未加载');
  }

  // 2. 降级：关键词匹配
  console.log('[AI] → 降级到关键词匹配');
  var result = Object.assign(resultBase, {
    testDrive: analyzeTestDrive(fixed.text),
    needs: analyzeNeeds(fixed.text),
    aiGenerated: false,
  });
  return result;
}

async function callAgnesAI(asrTextOrPrompt, isOrgReport) {
  var prompt = STATE.prompt;
  if (!prompt) throw new Error('提示词未加载');

  // 构建用户提示词
  var userPrompt;
  if (isOrgReport) {
    // 组织报告：直接使用传入的 prompt（已替换占位符）
    userPrompt = asrTextOrPrompt;
  } else {
    // 个人报告：将 ASR 文本和标准注入模板
    var template = prompt.userPromptTemplate;
    if (!template) throw new Error('userPromptTemplate 未定义');

    // 使用 replaceAll 确保所有占位符都被替换（模板中每个占位符只出现一次，这里用 replace 也够用）
    var asrText = (asrTextOrPrompt || '').substring(0, 8000);
    var standardsJson = JSON.stringify(STATE.standards[0] || {}, null, 2);
    var needsJson = JSON.stringify(STATE.standards[1] || {}, null, 2);

    userPrompt = template
      .replace(/\{\{ASR_TEXT\}\}/g, asrText)
      .replace(/\{\{STANDARDS_JSON\}\}/g, standardsJson)
      .replace(/\{\{NEEDS_JSON\}\}/g, needsJson);

    // 验证占位符是否都被替换了
    if (userPrompt.indexOf('{{ASR_TEXT}}') !== -1) {
      console.error('[Agnes] ⚠️ 警告：ASR_TEXT 占位符未被替换！');
    }
    if (userPrompt.indexOf('{{STANDARDS_JSON}}') !== -1) {
      console.error('[Agnes] ⚠️ 警告：STANDARDS_JSON 占位符未被替换！');
    }
    if (userPrompt.indexOf('{{NEEDS_JSON}}') !== -1) {
      console.error('[Agnes] ⚠️ 警告：NEEDS_JSON 占位符未被替换！');
    }
  }

  console.log('[Agnes] 发送请求，输入长度', Math.min((asrTextOrPrompt || '').length, 8000), '字符');
  console.log('[Agnes] User Prompt 长度：', userPrompt.length);
  console.log('[Agnes] User Prompt 前200字符：', userPrompt.substring(0, 200));

  // 超时配置：根据输入长度动态调整（大文本需要更长时间）
  // 实测数据：37K token 输入 + 8K token 输出，API 处理时间可达 2-4 分钟
  var inputLen = (asrTextOrPrompt || '').length;
  var timeoutMs, maxRetries;
  if (inputLen > 6000) {
    timeoutMs = 240000;   // 超长文本：4分钟
    maxRetries = 2;       // 允许重试2次
  } else if (inputLen > 3000) {
    timeoutMs = 180000;   // 长文本：3分钟
    maxRetries = 2;
  } else {
    timeoutMs = 120000;   // 普通文本：2分钟
    maxRetries = 1;
  }
  var RETRY_INCREMENT = 60000; // 每次重试增加1分钟

  for (var attempt = 0; attempt <= maxRetries; attempt++) {
    var controller = new AbortController();
    var timeoutId = setTimeout(function() { controller.abort(); }, timeoutMs);

    try {
      var startTime = Date.now();
      console.log('[Agnes] 第' + (attempt + 1) + '次请求，超时设置：' + (timeoutMs / 1000) + '秒（输入' + inputLen + '字符）');

      var resp = await fetch(CONFIG.apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + CONFIG.apiKey,
      },
      body: JSON.stringify({
        model: CONFIG.model,
        messages: [
          { role: 'system', content: prompt.systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.3,
        max_tokens: 8000,
      }),
      signal: controller.signal,
    });

    var elapsed = Date.now() - startTime;
    clearTimeout(timeoutId);
    console.log('[Agnes] HTTP 响应状态：', resp.status, '，耗时：', elapsed + 'ms');

    if (!resp.ok) {
      var errText = '';
      try { errText = await resp.text(); } catch(e2) {}
      console.error('[Agnes] 错误响应体：', errText.substring(0, 500));
      throw new Error('API HTTP ' + resp.status + ': ' + errText.substring(0, 200));
    }

    var data = await resp.json();
    var content = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) {
      console.error('[Agnes] API 返回结构：', JSON.stringify(data).substring(0, 300));
      throw new Error('API 返回为空或结构异常');
    }
    console.log('[Agnes] ✅ 成功获取 AI 回复，长度：', content.length);
    return content; // 成功直接返回
  } catch (e) {
    clearTimeout(timeoutId);
    var elapsed = Date.now() - (startTime || 0);

    if (e.name === 'AbortError') {
      console.warn('[Agnes] ⚠️ 第' + (attempt + 1) + '次请求超时（' + (elapsed / 1000).toFixed(1) + '秒）');
      if (attempt < maxRetries) {
        console.log('[Agnes] 🔄 自动重试第' + (attempt + 2) + '次（超时延长至' + ((timeoutMs + RETRY_INCREMENT) / 1000) + '秒）...');
        timeoutMs += RETRY_INCREMENT; // 每次重试增加60秒
        continue; // 继续下一次循环（重试）
      }
      // 重试次数用完
      throw new Error('请求超时（已重试' + maxRetries + '次）。可能原因：ASR文本太长、API服务繁忙。后端可能仍在处理，请稍后查看组织报告。');
    }
    // 非超时错误直接抛出
    throw e;
  }
  } // end for retry loop
}

function parseAIMarkdown(md, asrText) {
  // 解析 AI 返回的 Markdown 报告，提取结构化数据
  var testDrive = { completed: [], improved: [] };
  var needs = { excavated: [], supplement: [] };
  var coachSections = [];

  if (!md || md.length < 50) {
    console.warn('[Parse] AI 返回内容过短，跳过解析');
    return { testDrive: testDrive, needs: needs, aiMarkdown: md };
  }

  // 按 ## 分割章节
  var sections = md.split(/^##\s+/m);

  for (var i = 0; i < sections.length; i++) {
    var sec = sections[i];
    var lines = sec.split('\n');
    var title = lines[0] ? lines[0].trim() : '';

    // 二、试驾标准执行检核（放宽匹配条件）
    // 匹配：含"试驾" 或 "二、" 或 "标准执行" 或 "行为判定"
    var isTestDriveSection = title.indexOf('试驾') !== -1 ||
      title.indexOf('二、') !== -1 ||
      title.indexOf('标准执行') !== -1 ||
      title.indexOf('行为判定') !== -1;

    if (isTestDriveSection) {
      console.log('[Parse] 检测到试驾章节：「' + title + '」');
      var currentBlock = null;
      for (var j = 1; j < lines.length; j++) {
        var line = lines[j];
        // 放宽子标题匹配：已落地/已完成/执行项/✅ → completed
        // 可提升/未执行/待提升/⚠️ → improved
        if (/（一）|已落地|已完成|执行项|✅/.test(line)) { currentBlock = 'completed'; continue; }
        if (/（二）|可提升|未执行|待提升|⚠️|改进/.test(line)) { currentBlock = 'improved'; continue; }
        // 医配列表项（支持 - * 1. 1、 1） 等多种格式）
        if (/^\s*[-*•]\s|\d+[\.\、\)]\s/.test(line)) {
          var rawName = line.replace(/^\s*[-*•\d\.、\)）\s]+/, '').trim();
          // 去掉 AI 输出中的编号前缀和 emoji
          rawName = rawName.replace(/^\d+[\.、\)]\s*/, '').replace(/^[✅⚠️❌🔴🟡💭]\s*/, '').trim();
          if (rawName && currentBlock === 'completed') {
            testDrive.completed.push({ itemName: rawName, status: 'done', quote: findQuoteInMarkdown(sec, rawName) });
          } else if (rawName && currentBlock === 'improved') {
            testDrive.improved.push({ itemName: rawName, status: 'improve', behaviorDesc: rawName });
          }
        }
      }
      console.log('[Parse] 试驾解析结果：completed=' + testDrive.completed.length + ', improved=' + testDrive.improved.length);
    }

    // 三、客户需求分析（放宽匹配条件）
    // 匹配：含"需求" 或 "三、" 或 "客户需求" 或 "挖掘"
    var isNeedsSection = title.indexOf('需求') !== -1 ||
      title.indexOf('三、') !== -1 ||
      title.indexOf('客户需求') !== -1 ||
      title.indexOf('挖掘') !== -1;

    if (isNeedsSection) {
      console.log('[Parse] 检测到需求章节：「' + title + '」');
      var currentBlock2 = null;
      for (var k = 1; k < lines.length; k++) {
        var line2 = lines[k];
        if (/（一）|已有效|已发掘|已挖掘|✅/.test(line2)) { currentBlock2 = 'excavated'; continue; }
        if (/（二）|可补充|可深入|待补充|⚠️/.test(line2)) { currentBlock2 = 'supplement'; continue; }
        if (/^\s*[-*•]\s|\d+[\.\、\)]\s/.test(line2)) {
          var rawDimName = line2.replace(/^\s*[-*•\d\.、\)）\s]+/, '').trim();
          rawDimName = rawDimName.replace(/^\d+[\.、\)]\s*/, '').replace(/^[✅⚠️❌🔴🟡]\s*/, '').trim();
          if (rawDimName && currentBlock2 === 'excavated') {
            needs.excavated.push({ dimension: rawDimName, status: 'done', quote: findQuoteInMarkdown(sec, rawDimName) });
          } else if (rawDimName && currentBlock2 === 'supplement') {
            needs.supplement.push({ dimension: rawDimName, status: 'supplement' });
          }
        }
      }
      console.log('[Parse] 需求解析结果：excavated=' + needs.excavated.length + ', supplement=' + needs.supplement.length);
    }
  }

  return { testDrive: testDrive, needs: needs, aiMarkdown: md };
}

function findQuoteInMarkdown(mdSection, keyword) {
  var idx = mdSection.indexOf(keyword);
  if (idx === -1) return null;
  var start = Math.max(0, idx - 60);
  var end = Math.min(mdSection.length, idx + keyword.length + 60);
  var snippet = mdSection.substring(start, end).replace(/\n/g, ' ').trim();
  if (start > 0) snippet = '…' + snippet;
  if (end < mdSection.length) snippet = snippet + '…';
  return snippet;
}

// ---- 试驾标准检核 ----
function analyzeTestDrive(text) {
  var std = STATE.standards && STATE.standards[0];
  if (!std || !std.categories) {
    console.warn('[Analyze] 试驾标准未找到');
    return { completed: [], improved: [] };
  }

  var completed = [];
  var improved = [];

  std.categories.forEach(function(cat) {
    cat.items.forEach(function(item) {
      var matched = matchItem(text, item);
      var entry = {
        category: cat.name,
        itemName: item.name,
        desc: item.desc,
      };

      if (matched) {
        entry.status = 'done';
        entry.quote = findQuote(text, item);
        completed.push(entry);
      } else {
        entry.status = 'improve';
        entry.behaviorDesc = cat.name + ' — ' + item.name + ' 未检测到';
        entry.sampleScript = getTestDriveScript(item);
        improved.push(entry);
      }
    });
  });

  return { completed: completed, improved: improved };
}

function matchKeyword(text, keyword) {
  if (!keyword) return false;
  var clean = keyword.replace(/[：:，,。\.\?？！！；;]/g, '');
  var cleanText = text.replace(/[：:，,。\.\?？！！；;]/g, '');
  return cleanText.indexOf(clean) !== -1;
}

function matchItem(text, item) {
  if (item.keywords && item.keywords.length > 0) {
    for (var i = 0; i < item.keywords.length; i++) {
      if (matchKeyword(text, item.keywords[i])) return true;
    }
  }
  return matchKeyword(text, item.name) || matchKeyword(text, item.desc);
}

function findQuote(text, itemOrKeyword) {
  var keyword = itemOrKeyword;
  if (typeof itemOrKeyword === 'object' && itemOrKeyword !== null) {
    var kws = itemOrKeyword.keywords || [];
    for (var i = 0; i < kws.length; i++) {
      if (matchKeyword(text, kws[i])) { keyword = kws[i]; break; }
    }
    if (keyword === itemOrKeyword) keyword = itemOrKeyword.name || itemOrKeyword.q || '';
  }
  if (!keyword) return null;
  var idx = text.indexOf(keyword);
  if (idx === -1) {
    var short = keyword.substring(0, Math.min(6, keyword.length));
    idx = text.indexOf(short);
  }
  if (idx === -1) return null;
  var start = Math.max(0, idx - 40);
  var end = Math.min(text.length, idx + keyword.length + 40);
  var snippet = text.substring(start, end).replace(/\n/g, ' ').trim();
  if (start > 0) snippet = '…' + snippet;
  if (end < text.length) snippet = snippet + '…';
  return snippet;
}

function getTestDriveScript(item) {
  var scripts = {
    '驾照信息确认': '先生/女士，为了保障试驾安全，麻烦出示一下驾驶证，我这边做个登记。',
    '协议签署': '这是试驾协议，请您过目一下，没问题签个字就好。',
    '多路线提供': '我给您准备了两条路线，一条市区道路，一条快速路，您看可以吗？',
    '试驾流程介绍': '大概需要30到40分钟，我先带您熟悉一下车辆操作。',
    '手机APP远程操作': '您可以通过零跑APP远程控制空调、锁车、查看电量，很方便。',
    '钥匙介绍': '我们这款支持蓝牙钥匙和卡片钥匙，不用带手机也能解锁。',
    '为客户开车门': '我来帮您开门，注意头顶。',
    '试乘安全带提示': '请系上安全带，保障您的安全。',
    '辅助驾驶演示': '接下来我给您演示一下辅助驾驶功能。',
    '询问试驾感受': '刚才这段路开起来感觉怎么样？',
    '邀请回展厅': '试得差不多了，要不要回展厅详细看看？',
  };
  return scripts[item.name] || ('建议在' + item.desc + '环节补充"' + item.name + '"的动作。');
}

// ---- 客户需求分析检核 ----
function analyzeNeeds(text) {
  var std = STATE.standards && STATE.standards[1];
  if (!std || !std.dimensions) {
    console.warn('[Analyze] 需求分析标准未找到');
    return { excavated: [], supplement: [] };
  }

  var excavated = [];
  var supplement = [];

  std.dimensions.forEach(function(dim) {
    dim.items.forEach(function(item) {
      var matched = matchItem(text, item);
      var entry = {
        dimension: dim.name,
        question: item.q,
        purpose: item.purpose,
      };

      if (matched) {
        entry.status = 'done';
        entry.quote = findQuote(text, item);
        excavated.push(entry);
      } else {
        entry.status = 'supplement';
        entry.missingDesc = dim.name + ' — ' + item.q + ' 未主动挖掘';
        entry.sampleScript = getNeedsScript(dim.name);
        supplement.push(entry);
      }
    });
  });

  return { excavated: excavated, supplement: supplement };
}

function getNeedsScript(dimName) {
  var scripts = {
    '基础客户画像': '您平时主要自己开还是和家人一起用？',
    '核心用车场景': '您平时上下班单趟大概多远？家里方便充电吗？',
    '产品功能偏好': '您更看重哪方面，续航、智驾还是空间？',
    '预算与购车方案': '您的预算大概在什么区间？',
    '竞品对比与决策顾虑': '您目前还在对比哪几款车？',
    '购车节奏与跟进计划': '您大概什么时候想入手？',
  };
  return scripts[dimName] || '建议自然融入对话，避免查户口式追问。';
}

// ==================== 执行检核 ====================

async function startAudit() {
  console.log('[Audit] 开始检核，文件数：', STATE.files.length);

  if (STATE.files.length === 0) {
    alert('请先上传文件');
    return;
  }
  if (STATE.processing) {
    alert('检核进行中，请稍候');
    return;
  }
  if (!STATE.standards) {
    alert('检核标准尚未加载，请刷新页面后重试');
    return;
  }

  STATE.processing = true;
  var date = document.getElementById('auditDate').value;
  var party = document.getElementById('partyTag').value || '未标注';
  var btn = document.getElementById('startAuditBtn');
  var progress = document.getElementById('auditProgress');
  var fill = document.getElementById('progressFill');
  var detail = document.getElementById('progressDetail');

  btn.disabled = true;
  btn.textContent = '检核中...';
  if (progress) progress.style.display = 'block';
  if (fill) fill.style.width = '0%';

  // 初始化文件状态列表（用于实时显示每个文件的处理情况）
  var fileStatus = STATE.files.map(function(f, i) {
    return { name: f.name, status: 'pending', message: '等待处理' }; // pending / reading / auditing / success / error
  });
  var successCount = 0;

  function renderFileStatus() {
    if (!detail) return;
    var iconMap = { pending: '⏳', reading: '📖', auditing: '🤖', success: '✅', error: '❌' };
    var html = '<div style="margin-top:8px">';
    fileStatus.forEach(function(s, i) {
      var icon = iconMap[s.status] || '⏳';
      var color = s.status === 'error' ? '#ff3b30' : s.status === 'success' ? '#34c759' : '#86868b';
      html += '<div style="display:flex;align-items:center;padding:4px 0;font-size:13px">' +
        '<span style="margin-right:8px">' + icon + '</span>' +
        '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escapeHtml(s.name) + '</span>' +
        '<span style="color:' + color + ';font-size:12px;margin-left:8px">' + escapeHtml(s.message) + '</span>' +
        '</div>';
    });
    html += '</div>';
    detail.innerHTML = html;
  }

  renderFileStatus();

  for (var i = 0; i < STATE.files.length; i++) {
    var file = STATE.files[i];
    if (fill) fill.style.width = Math.round((i / STATE.files.length) * 100) + '%';

    fileStatus[i].status = 'reading';
    fileStatus[i].message = '读取中...';
    renderFileStatus();

    try {
      var raw = await readFileContent(file);
      console.log('[Audit] 文件读取成功：', file.name, '，长度：', raw.length);

      if (raw.length > 10000) raw = raw.substring(0, 10000);

      // 清洗 ASR 格式
      var cleaned = cleanAsrText(raw);
      console.log('[Audit] ASR 格式：', cleaned.format, '，清洗后长度：', cleaned.text.length);

      fileStatus[i].status = 'auditing';
      fileStatus[i].message = 'AI检核中...';
      renderFileStatus();

      var result = await analyzeUnified(cleaned.text, file.name, date, party, Date.now() + '_' + i);
      result.originalAsr = raw;
      result.cleanedAsr = cleaned.text;
      result.asrFormat = cleaned.format;

      STATE.auditResults.push(result);
      successCount++;

      var statusMsg = result.aiGenerated ? '✅ AI检核完成' : '⚠️ 关键词降级';
      if (result.aiError) statusMsg = '⚠️ ' + result.aiError.substring(0, 30);
      fileStatus[i].status = 'success';
      fileStatus[i].message = statusMsg;
      renderFileStatus();
      console.log('[Audit] 检核完成：', file.name, result);
    } catch (e) {
      var errMsg = (e.message || '未知错误').substring(0, 40);
      fileStatus[i].status = 'error';
      fileStatus[i].message = errMsg;
      renderFileStatus();
      console.error('[Audit]', '失败: ' + file.name + ' — ' + e.message, e);
    }
  }

  // 清空文件列表
  var totalCount = STATE.files.length;
  STATE.files = [];
  if (fill) fill.style.width = '100%';

  // 最终汇总
  var successFiles = fileStatus.filter(function(s) { return s.status === 'success'; });
  var errorFiles = fileStatus.filter(function(s) { return s.status === 'error'; });
  renderFileStatus();
  if (detail) detail.innerHTML += '<div style="margin-top:8px;font-weight:600;color:' + (errorFiles.length === 0 ? '#34c759' : '#ff9500') + '">' +
    '完成！成功 ' + successCount + '/' + totalCount +
    (errorFiles.length > 0 ? '（失败：' + errorFiles.map(function(s) { return s.name; }).join('、') + '）' : '') +
    '</div>';

  btn.disabled = false;
  btn.textContent = '🚀 开始AI检核';
  STATE.processing = false;
  renderFileList();

  if (successCount > 0) {
    if (detail) detail.textContent += '\n正在跳转到报告中心...';
    setTimeout(function() {
      if (progress) progress.style.display = 'none';
      switchTab('reports');
    }, 1000);
  } else {
    if (detail) detail.textContent += '\n所有文件处理失败，请检查文件格式后重试。';
    setTimeout(function() {
      if (progress) progress.style.display = 'none';
    }, 3000);
  }
}

// ==================== 个人报告 ====================

function loadReports() {
  var date = document.getElementById('reportDate').value;
  var results = STATE.auditResults.filter(function(r) { return r.date === date; });
  var list = document.getElementById('reportList');
  if (!list) {
    console.error('[Report] reportList 元素未找到');
    return;
  }

  console.log('[Report] 加载报告，日期：', date, '，匹配数：', results.length);

  if (results.length === 0) {
    list.innerHTML = '<p style="color:var(--text-2);padding:40px;text-align:center">当天暂无检核记录<br><span style="font-size:12px">（已检核 ' + STATE.auditResults.length + ' 条记录，日期分别是：' + STATE.auditResults.map(function(r) { return r.date; }).join('、') + '）</span></p>';
    return;
  }

  list.innerHTML = results.map(function(r) {
    var tdDone = (r.testDrive && r.testDrive.completed) ? r.testDrive.completed.length : 0;
    var ndDone = (r.needs && r.needs.excavated) ? r.needs.excavated.length : 0;
    var hasAI = r.aiGenerated && !!r.aiMarkdown;
    var scoreLabel = hasAI ? '✅' : (tdDone + ndDone);
    var metaExtra = hasAI
      ? '✅ AI智能检核'
      : '试驾' + tdDone + '项/需求' + ndDone + '项';
    if (!hasAI && tdDone === 0 && ndDone === 0) {
      metaExtra = '⚠️ 关键词匹配（未提取到结构化数据）';
    }
    return '<div class="report-card" onclick="showReport(\'' + r.id + '\')">' +
      '<div class="card-score" style="background:' + (hasAI ? 'var(--success)' : 'var(--accent)') + '">' + scoreLabel + '</div>' +
      '<div class="card-info">' +
        '<div class="card-name">' + escapeHtml(r.fileName) + '</div>' +
        '<div class="card-meta">' + escapeHtml(r.date) + ' · ' + escapeHtml(r.party) + ' · ' + metaExtra + '</div>' +
      '</div>' +
      '<div class="card-arrow">→</div>' +
      '</div>';
  }).join('');
}

function showReport(id) {
  console.log('[Report] 显示报告：', id);

  var r = null;
  for (var i = 0; i < STATE.auditResults.length; i++) {
    if (STATE.auditResults[i].id === id) { r = STATE.auditResults[i]; break; }
  }
  if (!r) {
    alert('报告未找到（id=' + id + '）');
    console.error('[Report] 报告未找到，已保存的报告：', STATE.auditResults.map(function(x) { return x.id; }));
    return;
  }

  STATE.currentReport = r;

  var titleEl = document.getElementById('reportTitle');
  if (titleEl) titleEl.textContent = r.fileName;

  var container = document.getElementById('markdownReport');
  if (!container) {
    console.error('[Report] markdownReport 元素未找到');
    return;
  }

  // 如果 AI 生成了 Markdown 报告，直接渲染
  if (r.aiMarkdown) {
    console.log('[Report] 使用 AI 生成的 Markdown 报告（长度：', r.aiMarkdown.length + '）');
    var aiBadge = r.aiGenerated
      ? '<div style="margin-bottom:12px"><span style="display:inline-block;background:rgba(52,199,89,0.15);color:#34c759;padding:2px 10px;border-radius:10px;font-size:12px;font-weight:600">✅ AI 智能检核</span></div>'
      : '';
    container.innerHTML = aiBadge + renderMarkdown(r.aiMarkdown);
  } else {
    console.log('[Report] 使用关键词匹配报告');
    container.innerHTML = renderReport(r);
  }

  var detailEl = document.getElementById('reportDetail');
  if (detailEl) {
    detailEl.style.display = 'block';
    detailEl.scrollIntoView({ behavior: 'smooth' });
  }
}

function renderReport(r) {
  var td = r.testDrive || { completed: [], improved: [] };
  var nd = r.needs || { excavated: [], supplement: [] };
  var parts = [];

  // 标题
  parts.push('<div style="margin-bottom:24px">');
  parts.push('<h2 style="font-size:20px;font-weight:700;margin:0 0 8px">录音发展式检核报告</h2>');
  parts.push('<div style="font-size:13px;color:var(--text-2)">');
  parts.push('报告日期：' + escapeHtml(r.date) + ' · 来源：' + escapeHtml(r.fileName) + ' · ' + escapeHtml(r.party));
  // AI 检核状态标识
  if (r.aiGenerated) {
    parts.push(' &nbsp;<span style="display:inline-block;background:rgba(52,199,89,0.15);color:#34c759;padding:1px 8px;border-radius:10px;font-size:11px;font-weight:600">✅ AI 智能检核</span>');
  } else {
    parts.push(' &nbsp;<span style="display:inline-block;background:rgba(255,149,0,0.12);color:#ff9500;padding:1px 8px;border-radius:10px;font-size:11px;font-weight:600">⚠️ 关键词匹配（降级）</span>');
  }
  parts.push('</div>');
  // AI 错误信息
  if (r.aiError) {
    parts.push('<div style="margin-top:6px;padding:6px 10px;background:rgba(255,59,48,0.08);border-left:3px solid #ff3b30;border-radius:0 6px 6px 0;font-size:12px;color:#ff3b30">');
    parts.push('<strong>AI 检核失败原因：</strong>' + escapeHtml(r.aiError));
    parts.push('</div>');
  }
  parts.push('</div>');

  // 转写提示
  if (r.asrCorrections && r.asrCorrections.length > 0) {
    parts.push('<div style="background:rgba(255,149,0,0.1);border-left:3px solid var(--warning);padding:8px 12px;margin-bottom:16px;font-size:13px">');
    parts.push('⚠️ 转写提示：以下术语已自动修正 — ' + escapeHtml(r.asrCorrections.join('；')));
    parts.push('</div>');
  }

  // ASR 格式信息（调试）
  if (r.asrFormat) {
    parts.push('<div style="margin-bottom:12px;font-size:12px;color:var(--text-2);background:var(--surface-2);padding:6px 10px;border-radius:6px">');
    parts.push('ASR 格式：' + escapeHtml(r.asrFormat));
    if (r.cleanedAsr) {
      var preview = r.cleanedAsr.substring(0, 200).replace(/\n/g, ' ');
      parts.push('<br>清洗后预览：' + escapeHtml(preview) + (r.cleanedAsr.length > 200 ? '…' : ''));
    }
    parts.push('</div>');
  }

  // 一、基础信息
  parts.push('<h3 style="font-size:16px;font-weight:600;margin:20px 0 8px;padding-bottom:6px;border-bottom:2px solid var(--border)">一、录音基础信息与核心概括</h3>');
  parts.push('<div style="font-size:14px;line-height:1.8">');
  parts.push('销售顾问编号：S' + padZero(Math.floor(Math.random() * 99) + 1, 3) + '<br>');
  parts.push('客户编号：C' + padZero(Math.floor(Math.random() * 99) + 1, 3) + '<br>');
  parts.push('试驾车型：零跑 ' + guessModel(r) + '<br>');
  parts.push('试驾时长：约30-40分钟<br>');
  parts.push('试驾路线：市区 + 快速路<br>');
  parts.push('</div>');
  parts.push('<div style="margin-top:8px;font-size:14px;line-height:1.8">' + escapeHtml(guessSummary(r)) + '</div>');

  // 二、试驾检核
  parts.push('<h3 style="font-size:16px;font-weight:600;margin:24px 0 8px;padding-bottom:6px;border-bottom:2px solid var(--border)">二、试驾标准执行检核</h3>');

  parts.push('<h4 style="font-size:14px;font-weight:600;margin:12px 0 6px;color:var(--success)">（一）已执行项</h4>');
  if (td.completed.length > 0) {
    td.completed.forEach(function(item, i) {
      parts.push('<div style="margin:6px 0;padding:6px 10px;background:var(--surface-2);border-radius:6px;font-size:13px">');
      parts.push((i + 1) + '. <strong>' + escapeHtml(item.category + ' — ' + item.itemName) + '</strong>');
      if (item.quote) {
        parts.push('<div style="margin-top:4px;padding-left:8px;border-left:2px solid var(--border);color:var(--text-2);font-size:12px">');
        parts.push(escapeHtml(item.quote));
        parts.push('</div>');
      }
      parts.push('</div>');
    });
  } else {
    parts.push('<div style="color:var(--text-2);font-size:13px">全程未检测到明确的试驾标准执行动作。</div>');
  }

  parts.push('<h4 style="font-size:14px;font-weight:600;margin:12px 0 6px;color:var(--warning)">（二）可提升项</h4>');
  if (td.improved.length > 0) {
    td.improved.forEach(function(item, i) {
      parts.push('<div style="margin:8px 0;padding:8px 12px;background:rgba(255,149,0,0.05);border-radius:6px;font-size:13px">');
      parts.push((i + 1) + '. ' + escapeHtml(item.behaviorDesc));
      parts.push('<div style="margin-top:4px;color:var(--text-2)">参考话术：' + escapeHtml(item.sampleScript) + '</div>');
      parts.push('</div>');
    });
  } else {
    parts.push('<div style="color:var(--success);font-size:13px">🎉 试驾标准中所有关键项均已落地执行。</div>');
  }

  // 三、需求分析
  parts.push('<h3 style="font-size:16px;font-weight:600;margin:24px 0 8px;padding-bottom:6px;border-bottom:2px solid var(--border)">三、客户需求分析完整度检核</h3>');

  parts.push('<h4 style="font-size:14px;font-weight:600;margin:12px 0 6px;color:var(--success)">（一）已有效挖掘项</h4>');
  if (nd.excavated.length > 0) {
    nd.excavated.forEach(function(item, i) {
      parts.push('<div style="margin:6px 0;padding:6px 10px;background:var(--surface-2);border-radius:6px;font-size:13px">');
      parts.push((i + 1) + '. <strong>【' + escapeHtml(item.dimension) + '】</strong>' + escapeHtml(item.question));
      if (item.quote) {
        parts.push('<div style="margin-top:4px;padding-left:8px;border-left:2px solid var(--border);color:var(--text-2);font-size:12px">');
        parts.push(escapeHtml(item.quote));
        parts.push('</div>');
      }
      parts.push('</div>');
    });
  } else {
    parts.push('<div style="color:var(--text-2);font-size:13px">全程未检测到明确的客户需求挖掘动作。</div>');
  }

  parts.push('<h4 style="font-size:14px;font-weight:600;margin:12px 0 6px;color:var(--warning)">（二）可补充挖掘项</h4>');
  if (nd.supplement.length > 0) {
    nd.supplement.forEach(function(item, i) {
      parts.push('<div style="margin:8px 0;padding:8px 12px;background:rgba(255,149,0,0.05);border-radius:6px;font-size:13px">');
      parts.push((i + 1) + '. ' + escapeHtml(item.missingDesc));
      parts.push('<div style="margin-top:4px">建议话术：' + escapeHtml(item.sampleScript) + '</div>');
      parts.push('</div>');
    });
  } else {
    parts.push('<div style="color:var(--success);font-size:13px">🎉 六大维度需求挖掘完整度高。</div>');
  }

  // 四、教练面谈指引
  parts.push('<h3 style="font-size:16px;font-weight:600;margin:24px 0 8px;padding-bottom:6px;border-bottom:2px solid var(--border)">四、教练式一对一面谈指引</h3>');
  parts.push(buildCoachSection(r));

  return parts.join('\n');
}

function guessModel(r) {
  var text = r.asrText || '';
  if (text.indexOf('C10') !== -1) return 'C10';
  if (text.indexOf('C11') !== -1) return 'C11';
  if (text.indexOf('C16') !== -1) return 'C16';
  return 'C10（推测）';
}

function guessSummary(r) {
  var text = r.asrText || '';
  var topics = [];
  if (text.indexOf('充电') !== -1 || text.indexOf('家充') !== -1) topics.push('充电条件');
  if (text.indexOf('续航') !== -1) topics.push('续航');
  if (text.indexOf('智驾') !== -1 || text.indexOf('辅助驾驶') !== -1) topics.push('智驾');
  if (text.indexOf('对比') !== -1 || text.indexOf('竞品') !== -1) topics.push('竞品对比');
  if (text.indexOf('预算') !== -1 || text.indexOf('价格') !== -1) topics.push('预算');
  var summary = '本次试驾';
  if (topics.length > 0) summary += '围绕' + topics.join('、') + '展开';
  summary += '。试驾流程' + ((r.testDrive && r.testDrive.completed && r.testDrive.completed.length > 5) ? '基本完整' : '有待完善');
  summary += '，需求挖掘' + ((r.needs && r.needs.excavated && r.needs.excavated.length > 3) ? '较为充分' : '尚有提升空间') + '。';
  return summary;
}

function buildCoachSection(r) {
  var td = r.testDrive || { completed: [], improved: [] };
  var nd = r.needs || { excavated: [], supplement: [] };
  var parts = [];

  parts.push('<div style="margin:8px 0;padding:8px 12px;background:rgba(52,199,89,0.08);border-radius:6px;font-size:13px;line-height:1.8">');
  parts.push('<strong>1. 开场肯定</strong><br>');
  var highlight = (td.completed.length > 0) ? td.completed[0].itemName : '试驾礼仪';
  parts.push('"这次试驾里，你在' + escapeHtml(highlight) + '这块做得很扎实，');
  parts.push('客户体验感应该会不错。你自己觉得这次试驾下来，哪些地方挺满意的？"');
  parts.push('</div>');

  parts.push('<div style="margin:8px 0;padding:8px 12px;background:rgba(0,122,255,0.05);border-radius:6px;font-size:13px;line-height:1.8">');
  parts.push('<strong>2. 探讨：一起看可提升的点</strong><br>');
  if (td.improved.length > 0) {
    parts.push('"我看' + escapeHtml(td.improved[0].itemName) + '这块还可以加强，你当时是怎么考虑的呀？<br>');
    parts.push('如果下次遇到类似情况，你觉得可以怎么调整？"');
  } else {
    parts.push('"整体做得不错，你觉得哪块还可以再精进一点？"');
  }
  parts.push('</div>');

  parts.push('<div style="margin:8px 0;padding:8px 12px;background:rgba(175,82,222,0.05);border-radius:6px;font-size:13px;line-height:1.8">');
  parts.push('<strong>3. 支持：询问需要的资源与帮助</strong><br>');
  parts.push('"关于需求挖掘这块，你觉得需要我给你补点话术、还是安排导师陪访、还是夕会专门练几天？"');
  parts.push('</div>');

  parts.push('<div style="margin:8px 0;padding:8px 12px;background:rgba(255,149,0,0.08);border-radius:6px;font-size:13px;line-height:1.8">');
  parts.push('<strong>4. 共识行动项</strong><br>');
  parts.push('• 接下来3天的试驾，主动询问充电条件和通勤里程<br>');
  parts.push('• 试驾结束引导回展厅，不直接送离<br>');
  parts.push('• 3天后夕会复盘2条录音');
  parts.push('</div>');

  return parts.join('\n');
}

// ==================== 组织报告 ====================

function loadOrgReport() {
  var date = document.getElementById('reportDate').value;
  var results = STATE.auditResults.filter(function(r) { return r.date === date; });
  var summary = document.getElementById('orgSummary');
  if (!results.length) {
    if (summary) summary.style.display = 'none';
    return;
  }
  if (summary) summary.style.display = 'block';

  var avgTd = 0, avgNd = 0;
  results.forEach(function(r) {
    avgTd += (r.testDrive && r.testDrive.completed) ? r.testDrive.completed.length : 0;
    avgNd += (r.needs && r.needs.excavated) ? r.needs.excavated.length : 0;
  });
  avgTd = Math.round(avgTd / results.length * 10) / 10;
  avgNd = Math.round(avgNd / results.length * 10) / 10;

  var orgStats = document.getElementById('orgStats');
  if (orgStats) {
    orgStats.innerHTML =
      '<div style="display:flex;gap:16px;margin:12px 0">' +
        '<div style="flex:1;padding:12px;text-align:center;background:var(--surface-2);border-radius:8px">' +
          '<div style="font-size:24px;font-weight:700">' + results.length + '</div>' +
          '<div style="font-size:12px;color:var(--text-2)">检核总数</div>' +
        '</div>' +
        '<div style="flex:1;padding:12px;text-align:center;background:var(--surface-2);border-radius:8px">' +
          '<div style="font-size:24px;font-weight:700;color:var(--accent)">' + avgTd + '</div>' +
          '<div style="font-size:12px;color:var(--text-2)">平均试驾完成项</div>' +
        '</div>' +
        '<div style="flex:1;padding:12px;text-align:center;background:var(--surface-2);border-radius:8px">' +
          '<div style="font-size:24px;font-weight:700;color:var(--dim-2)">' + avgNd + '</div>' +
          '<div style="font-size:12px;color:var(--text-2)">平均需求挖掘项</div>' +
        '</div>' +
      '</div>';
  }

  var orgRecords = document.getElementById('orgRecords');
  if (orgRecords) {
    orgRecords.innerHTML = results.map(function(r) {
      var tdDone = (r.testDrive && r.testDrive.completed) ? r.testDrive.completed.length : 0;
      var ndDone = (r.needs && r.needs.excavated) ? r.needs.excavated.length : 0;
      return '<div style="display:flex;align-items:center;gap:12px;padding:8px 12px;background:var(--surface-2);border-radius:6px;margin-bottom:6px;cursor:pointer;font-size:13px" onclick="showReport(\'' + r.id + '\')">' +
        '<span style="flex:1">' + escapeHtml(r.fileName) + '</span>' +
        '<span style="color:var(--text-2)">' + escapeHtml(r.party || '') + '</span>' +
        '<span style="font-weight:600;color:var(--accent)">' + tdDone + '+' + ndDone + '</span>' +
        '</div>';
    }).join('');
  }
}

// ==================== 导出 PDF ====================

function exportPDF() {
  var r = STATE.currentReport;
  if (!r) return;

  var w = window.open('about:blank', '_blank');
  if (!w) {
    alert('弹窗被浏览器拦截，请允许弹窗后重试');
    return;
  }
  var doc = w.document;

  // 决定使用哪种渲染方式
  var reportHtml;
  var isAI = !!(r.aiMarkdown && r.aiGenerated);

  if (isAI) {
    // AI 生成的报告：用 showdown 渲染 Markdown
    reportHtml = renderMarkdown(r.aiMarkdown);
  } else {
    // 关键词降级报告：用结构化模板
    reportHtml = renderReport(r);
  }

  // 构建 PDF 导出页面的完整 HTML
  var aiBadge = isAI
    ? '<div style="margin-bottom:16px;padding:4px 12px;background:#e8f5e9;color:#2e7d32;border-radius:12px;display:inline-block;font-size:12px;font-weight:600">✅ AI 智能检核</div>'
    : '<div style="margin-bottom:16px;padding:4px 12px;background:#fff3e0;color:#e65100;border-radius:12px;display:inline-block;font-size:12px;font-weight:600">⚠️ 关键词匹配（降级）</div>';

  doc.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>检核报告 - ' + escapeHtml(r.fileName) + '</title>' +
    '<script src="https://cdn.jsdelivr.net/npm/showdown@2.1.0/dist/showdown.min.js"></script>' +
    '<style>' +
    'body{font-family:-apple-system,"Microsoft YaHei","PingFang SC",sans-serif;font-size:14px;line-height:1.8;padding:40px;max-width:800px;margin:0 auto;color:#1d1d1f}' +
    'h1{font-size:22px;font-weight:700;margin:0 0 8px;padding-bottom:10px;border-bottom:3px solid #1d1d1f}' +
    'h2{font-size:18px;font-weight:700;margin:28px 0 10px;padding-bottom:6px;border-bottom:2px solid #d2d2d7}' +
    'h3{font-size:15px;font-weight:600;margin:20px 0 8px}' +
    'h4{font-size:14px;font-weight:600;margin:14px 0 6px;color:#007aff}' +
    'strong{font-weight:600}' +
    'blockquote{border-left:3px solid #007aff;padding:10px 16px;margin:10px 0;background:#f0f7ff;border-radius:0 8px 8px 0;font-size:13px}' +
    'ul,ol{padding-left:24px;margin:8px 0}li{margin-bottom:4px}' +
    'table{width:100%;border-collapse:collapse;margin:12px 0;font-size:13px}' +
    'th,td{border:1px solid #d2d2d7;padding:8px 12px;text-align:left}' +
    'th{background:#f5f5f7;font-weight:600}' +
    'hr{border:none;border-top:1px solid #d2d2d7;margin:24px 0}' +
    'code{background:#f0f0f2;padding:2px 6px;border-radius:4px;font-size:13px}' +
    '.meta-info{font-size:13px;color:#86868b;margin-bottom:16px}' +
    '@media print{body{padding:0}@page{margin:18mm;size:A4} .no-print{display:none!important}}' +
    '</style></head><body>' +

    // 标题区
    '<h1>📋 录音发展式检核报告</h1>' +
    '<div class="meta-info">' +
    '<strong>报告日期：</strong>' + escapeHtml(r.date) +
    ' &nbsp;|&nbsp; <strong>来源：</strong>' + escapeHtml(r.fileName) +
    ' &nbsp;|&nbsp; <strong>标识：</strong>' + escapeHtml(r.party) +
    '</div>' +
    aiBadge +

    // 报告正文
    reportHtml +

    // 页脚操作按钮（打印时隐藏）
    '<div class="no-print" style="text-align:center;margin-top:40px;padding-top:24px;border-top:1px solid #d2d2d7">' +
    '<button onclick="window.print()" style="padding:10px 28px;font-size:15px;font-weight:600;background:#007aff;color:#fff;border:none;border-radius:8px;cursor:pointer">🖨️ 打印 / 导出 PDF</button>' +
    '&nbsp;&nbsp;' +
    '<button onclick="window.close()" style="padding:10px 20px;font-size:14px;background:#f0f0f2;border:none;border-radius:8px;cursor:pointer">关闭</button>' +
    '</div>' +

    '</body></html>');
  doc.close();
}

/**
 * 生成 AI 组织报告（基于本周期所有检核结果）
 */
async function generateAIOrgReport() {
  var btn = document.getElementById('btnGenOrgReport');
  var status = document.getElementById('orgReportStatus');
  var results = STATE.auditResults;
  if (!results || results.length === 0) {
    alert('暂无检核数据，请先完成个人录音检核。');
    return;
  }

  btn.disabled = true;
  btn.textContent = '生成中...';
  status.textContent = '正在调用 AI 生成组织报告...';
  status.style.color = 'var(--text-2)';

  try {
    // 构建输入数据（优先传 AI 原始报告，结构化数据作为补充）
    var inputData = {
      cycleResults: results.map(function(r) {
        return {
          salesId: r.party,
          date: r.date,
          fileName: r.fileName,
          // 结构化数据（可能为空，如果 parseAIMarkdown 解析失败）
          testDrive: r.testDrive || { completed: [], improved: [] },
          needs: r.needs || { excavated: [], supplement: [] },
          aiGenerated: r.aiGenerated,
          // AI 原始 Markdown 报告（最完整的数据源，优先使用）
          aiRawReport: r.aiMarkdown || r.aiRawResponse || null
        };
      }),
      summary: {
        total: results.length,
        aiCount: results.filter(function(r) { return r.aiGenerated; }).length,
        hasRawReports: results.filter(function(r) { return !!r.aiMarkdown || !!r.aiRawResponse; }).length
      }
    };

    var prompt = STATE.prompt;
    if (!prompt || !prompt.orgPromptTemplate) {
      throw new Error('缺少组织报告提示词，请导入完整提示词（含 orgPromptTemplate）');
    }

    var userPrompt = prompt.orgPromptTemplate.replace('{{ORG_DATA}}', JSON.stringify(inputData, null, 2));

    console.log('[OrgReport] 开始生成 AI 组织报告，数据条数：', results.length);

    var aiReport = await callAgnesAI(userPrompt, true); // true = 是组织报告

    if (aiReport && aiReport.length > 50) {
      console.log('[OrgReport] ✅ 生成成功，长度：', aiReport.length);
      var container = document.getElementById('aiOrgReport');
      container.innerHTML = renderMarkdown(aiReport);
      container.style.display = 'block';
      status.textContent = '✅ 生成完成';
      status.style.color = 'var(--success)';
    } else {
      throw new Error('AI 返回内容过短或为空');
    }
  } catch (e) {
    console.error('[OrgReport] 生成失败：', e.message);
    status.textContent = '❌ 生成失败：' + e.message;
    status.style.color = 'var(--danger)';
  } finally {
    btn.disabled = false;
    btn.textContent = '🧠 生成AI组织报告';
  }
}

function exportOrgPDF() {
  var date = document.getElementById('reportDate').value;
  var results = STATE.auditResults.filter(function(r) { return r.date === date; });
  if (results.length === 0) { alert('暂无数据'); return; }

  var w = window.open('about:blank', '_blank');
  if (!w) { alert('弹窗被浏览器拦截'); return; }
  var doc = w.document;

  // 获取 AI 生成的组织报告内容（如果有）
  var aiOrgReportContainer = document.getElementById('aiOrgReport');
  var aiReportHtml = (aiOrgReportContainer && aiOrgReportContainer.innerHTML)
    ? aiOrgReportContainer.innerHTML
    : '';

  // 如果没有 AI 报告，提示用户先生成
  if (!aiReportHtml || aiReportHtml.trim().length < 50) {
    doc.close();
    w.alert('暂无 AI 组织报告内容，请先点击「生成AI组织报告」按钮，生成完成后再导出。');
    w.close();
    return;
  }

  var html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>组织单日报告 — ' + date + '</title>' +
    '<script src="https://cdn.jsdelivr.net/npm/showdown@2.1.0/dist/showdown.min.js"></script>' +
    '<style>' +
    'body{font-family:-apple-system,"Microsoft YaHei","PingFang SC",sans-serif;font-size:14px;line-height:1.8;padding:40px;max-width:800px;margin:0 auto;color:#1d1d1f}' +
    'h1{font-size:22px;font-weight:700;margin:0 0 8px;padding-bottom:10px;border-bottom:3px solid #1d1d1f}' +
    'h2{font-size:18px;font-weight:700;margin:28px 0 10px;padding-bottom:6px;border-bottom:2px solid #d2d2d7}' +
    'h3{font-size:15px;font-weight:600;margin:20px 0 8px}' +
    'h4{font-size:14px;font-weight:600;margin:14px 0 6px;color:#007aff}' +
    'strong{font-weight:600}' +
    'blockquote{border-left:3px solid #007aff;padding:10px 16px;margin:10px 0;background:#f0f7ff;border-radius:0 8px 8px 0;font-size:13px}' +
    'ul,ol{padding-left:24px;margin:8px 0}li{margin-bottom:4px}' +
    'table{width:100%;border-collapse:collapse;margin:12px 0;font-size:13px}' +
    'th,td{border:1px solid #d2d2d7;padding:8px 12px;text-align:left}' +
    'th{background:#f5f5f7;font-weight:600}' +
    'hr{border:none;border-top:1px solid #d2d2d7;margin:24px 0}' +
    'code{background:#f0f0f2;padding:2px 6px;border-radius:4px;font-size:13px}' +
    '.meta-info{font-size:13px;color:#86868b;margin-bottom:16px}' +
    '.org-card{padding:12px;margin:8px 0;background:#f5f5f7;border-radius:8px}' +
    '@media print{@page{margin:18mm;size:A4} .no-print{display:none!important}}' +
    '</style></head><body>';

  html += '<h1>📊 组织检核情报汇总报告</h1>';
  html += '<div class="meta-info"><strong>报告日期：</strong>' + escapeHtml(date) + ' &nbsp;|&nbsp; <strong>检核条数：</strong>' + results.length + ' 条</div>';

  // 注入 AI 生成的完整组织报告正文
  html += '<div id="org-report-content">';
  html += aiReportHtml;
  html += '</div>';

  html += '<div class="no-print" style="text-align:center;margin-top:40px;padding-top:24px;border-top:1px solid #d2d2d7">' +
    '<button onclick="window.print()" style="padding:10px 28px;font-size:15px;font-weight:600;background:#007aff;color:#fff;border:none;border-radius:8px;cursor:pointer">🖨️ 打印 / 导出 PDF</button>&nbsp;&nbsp;' +
    '<button onclick="window.close()" style="padding:10px 20px;font-size:14px;background:#f0f0f2;border:none;border-radius:8px;cursor:pointer">关闭</button>' +
    '</div>';

  html += '</body></html>';
  doc.write(html);
  doc.close();
}

// ==================== 设置页 ====================

function renderSettings() {
  var container = document.getElementById('dimensionsConfig');
  if (!container) return;
  if (!STATE.standards) {
    container.innerHTML = '<p style="color:var(--text-2)">标准加载中，请刷新页面...</p>';
    return;
  }

  container.innerHTML = STATE.standards.map(function(std) {
    if (std.categories) {
      return '<div style="margin-bottom:16px">' +
        '<h4>🚗 ' + escapeHtml(std.name) + '</h4>' +
        std.categories.map(function(cat) {
          return '<div style="margin:8px 0;padding:8px 12px;background:var(--surface-2);border-radius:6px">' +
            '<strong>' + escapeHtml(cat.name) + '</strong>（' + cat.items.length + '项）<br>' +
            '<span style="font-size:12px;color:var(--text-2)">' +
              cat.items.map(function(i) { return '<span style="background:var(--surface);padding:2px 8px;border-radius:4px;margin:2px;display:inline-block">' + escapeHtml(i.name) + '</span>'; }).join(' ') +
            '</span>' +
            '</div>';
        }).join('') +
        '</div>';
    }
    if (std.dimensions) {
      return '<div style="margin-bottom:16px">' +
        '<h4>📋 ' + escapeHtml(std.name) + '</h4>' +
        std.dimensions.map(function(d) {
          return '<div style="margin:6px 0;padding:6px 10px;background:var(--surface-2);border-radius:6px;font-size:13px">' +
            '<strong>' + escapeHtml(d.name) + '</strong>' +
            '<span style="font-size:12px;color:var(--text-2);margin-left:8px">' + escapeHtml(d.purpose || '') + '</span>' +
            '</div>';
        }).join('') +
        '</div>';
    }
    return '';
  }).join('');
}

// ==================== 工具函数 ====================

function padZero(num, len) {
  var s = String(num);
  while (s.length < len) s = '0' + s;
  return s;
}

function escapeHtml(text) {
  if (!text) return '';
  var div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function renderMarkdown(md) {
  if (!md) return '';
  // 优先使用全局 showdown 库（已在 index.html 中引入）
  if (typeof showdown !== 'undefined') {
    try {
      var converter = new showdown.Converter({
        tables: true,
        tasklists: true,
        strikethrough: true,
      });
      return converter.makeHtml(md);
    } catch(e) {
      console.warn('[Markdown] showdown 渲染失败，使用内置解析：', e.message);
    }
  }
  // 内置 Markdown 解析 fallback（覆盖常用语法）
  return parseMarkdownBasic(md);
}

/**
 * 基础 Markdown 解析器（showdown 不可用时的 fallback）
 * 覆盖：标题、粗体、斜体、列表、引用、代码、分隔线
 */
function parseMarkdownBasic(md) {
  var html = escapeHtml(md);
  // 标题
  html = html.replace(/^#### (.+)$/gm, '<h4>$1</h4>');
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
  // 粗体 + 斜体
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  // 无序列表
  html = html.replace(/^[\-\*] (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');
  // 有序列表
  html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');
  // 引用
  html = html.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>');
  // 分隔线
  html = html.replace(/^---+$/gm, '<hr>');
  // 段落换行
  html = html.replace(/\n\n/g, '</p><p>');
  html = html.replace(/\n/g, '<br>');
  return '<p>' + html + '</p>';
}

// ==================== 提示词导出/导入 ====================

function exportPrompt() {
  var prompt = STATE.prompt || PROMPT_DATA || buildDefaultPrompt();
  var json = JSON.stringify(prompt, null, 2);
  var blob = new Blob([json], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'prompt-' + (prompt.version || 'custom') + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  alert('提示词已导出为 ' + a.download);
}

function importPrompt(input) {
  var file = input.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var prompt = JSON.parse(e.target.result);
      if (!prompt.systemPrompt || !prompt.userPromptTemplate) {
        alert('无效的提示词文件：缺少 systemPrompt 或 userPromptTemplate 字段');
        return;
      }
      localStorage.setItem('callAuditPrompt', JSON.stringify(prompt));
      STATE.prompt = prompt;
      STATE.promptVersion = prompt.version || 'custom';
      updatePromptUI();
      alert('提示词已导入！版本：' + STATE.promptVersion + '，已立即生效。');
      renderSettings(); // 刷新设置页显示
    } catch (err) {
      alert('导入失败：' + err.message);
    }
  };
  reader.readAsText(file);
  input.value = '';
}



// ==================== 提示词 UI 更新 ====================

function updatePromptUI() {
  var verEl = document.getElementById('promptVersionDisplay');
  var prevEl = document.getElementById('promptPreview');
  var p = STATE.prompt || PROMPT_DATA || buildDefaultPrompt();
  if (verEl) verEl.textContent = p.version || STATE.promptVersion || 'unknown';
  if (prevEl) {
    var preview = '';
    if (p.systemPrompt) preview += p.systemPrompt.substring(0, 120) + '...';
    prevEl.textContent = preview || '（无预览）';
  }
}

// 在 loadPrompt 末尾调用
function loadPrompt() {
  // 【强制优先从 prompt.json 加载】（如果文件存在）
  var xhr = new XMLHttpRequest();
  xhr.open('GET', 'prompt.json?t=' + Date.now(), false);
  try {
    xhr.send(null);
    if (xhr.status === 200) {
      var filePrompt = JSON.parse(xhr.responseText);
      if (filePrompt && filePrompt.version) {
        STATE.prompt = filePrompt;
        STATE.promptVersion = filePrompt.version;
        console.log('[Prompt] ✅ 已从 prompt.json 加载，版本：', STATE.promptVersion);
        updatePromptUI();
        return;
      }
    }
  } catch(e) { console.warn('[Prompt] prompt.json 加载失败，尝试备用方案：', e); }

  // 备用1：从 localStorage 加载
  var localPrompt = localStorage.getItem('callAuditPrompt');
  if (localPrompt) {
    try {
      STATE.prompt = JSON.parse(localPrompt);
      STATE.promptVersion = STATE.prompt.version || 'custom';
      console.log('[Prompt] 已加载本地自定义提示词，版本：', STATE.promptVersion);
      updatePromptUI();
      return;
    } catch(e) { console.warn('[Prompt] 本地提示词解析失败：', e); }
  }

  // 备用2：从内嵌 PROMPT_DATA 加载
  if (PROMPT_DATA && PROMPT_DATA.version) {
    STATE.prompt = PROMPT_DATA;
    STATE.promptVersion = PROMPT_DATA.version;
    console.log('[Prompt] 已加载内嵌提示词，版本：', STATE.promptVersion);
    updatePromptUI();
    return;
  }

  // 最终备用：生成默认 Prompt
  STATE.prompt = buildDefaultPrompt();
  STATE.promptVersion = 'default';
  console.warn('[Prompt] ⚠️ 使用默认提示词');
  updatePromptUI();
}

// ==================== 启动 ====================
// 脚本在 body 底部加载，DOM 已就绪，直接执行 init()
console.log('[CallAudit] 脚本加载完成，开始初始化...');
init();
