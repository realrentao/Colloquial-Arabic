/* ============================================================
   教材注册表 · 全站唯一的教材清单来源
   ------------------------------------------------------------
   总导航页 index.html 只读取本文件，不写死任何一本教材。
   追加新教材时：只需在 books 数组里增加一条同结构的记录，
   并把新教材的页面目录放到 books/<id>/ 下即可。
   index.html、样式、已接入教材的页面都无需改动。
   预留位会自动让位：卡片总数固定为 totalSlots，
   真实教材排在前，剩余位置自动渲染为同版式的空白占位卡。
   ============================================================ */
window.LIBRARY = {
  name: "阿拉伯语口语学习站",
  name_ar: "مَوْقِعُ تَعَلُّمِ الْعَرَبِيَّةِ الْمُحَكَّاةِ",
  tagline: "面向中国学习者的阿拉伯语口语学习站 · 教材以「册」为单位逐册接入",
  totalSlots: 6,
  slotNote: "空白教材位与已接入教材位同级、同版式、同入口规则；新增教材只需在 assets/catalog.js 的 books 数组追加一条记录，占位卡会自动让位，无需改动任何现有页面。",
  books: [
    {
      id: "egyptian-arabic",
      status: "active",
      title_zh: "埃及口语",
      title_ar: "الْعَرَبِيَّةُ الْمِصْرِيَّةُ",
      title_original: "Colloquial Arabic of Egypt · The Complete Course for Beginners",
      authors: "简·怀特威克（Jane Wightwick）／马哈茂德·加法尔（Mahmoud Gaafar）",
      edition: "Routledge 第三版，2014",
      entry: "books/egyptian-arabic/index.html",
      brief: "埃及方言入门到进阶的完整课程。",
      summary: "埃及方言入门到进阶的完整课程。本站将原书全部罗马音转写改写为带完整元音标注的阿拉伯文，英文讲解润色为中文，并按「发音 → 字母 → 15 个单元 → 语法总表 → 词汇表」重整为可逐级展开的学习流程。",
      tags: ["埃及方言", "零起点 → B1", "带元音标注", "中文精讲", "已接入"],
      stats: [
        { label: "正课单元", value: "15" },
        { label: "情景对话", value: "32" },
        { label: "词条", value: "852" },
        { label: "练习题", value: "661" }
      ],
      level: "第 01 册 · 已接入"
    },
    {
      id: "levantine-arabic",
      status: "active",
      title_zh: "黎凡特口语",
      title_ar: "الْعَرَبِيَّةُ الشَّامِيَّةُ",
      title_original: "Colloquial Arabic of the Levantine · The Complete Course for Beginners",
      authors: "穆罕默德·阿尔-马斯里（Mohammad Al-Masri）",
      edition: "Routledge 第一版，2016",
      entry: "books/levantine-arabic/index.html",
      brief: "黎凡特方言（叙利亚、黎巴嫩、约旦、巴勒斯坦一带）零起点到 B1 的完整课程。",
      summary: "黎凡特方言（叙利亚、黎巴嫩、约旦、巴勒斯坦一带）零起点到 B1 的完整课程。本站将原书罗马音转写改写为带完整元音标注的阿拉伯文，英文讲解润色为中文，并按「发音 → 字母 → 13 个单元 → 语法总表 → 词汇总表」重整为可逐级展开的学习流程。",
      tags: ["黎凡特方言", "零起点 → B1", "带元音标注", "中文精讲", "已接入"],
      stats: [
        { label: "正课单元", value: "13" },
        { label: "情景对话", value: "420" },
        { label: "词条", value: "763" },
        { label: "练习题", value: "370" }
      ],
      level: "第 02 册 · 已接入"
    },
    {
      id: "gulf-arabic",
      status: "active",
      title_zh: "海湾口语",
      title_ar: "اَلْعَرَبِيَّةُ الْخَلِيجِيَّةُ",
      title_original: "Colloquial Arabic of the Gulf · The Complete Course for Beginners",
      authors: "克莱夫·霍尔斯（Clive Holes）",
      edition: "Routledge 第一版，2016",
      entry: "books/gulf-arabic/index.html",
      brief: "海湾方言（科威特、巴林、卡塔尔、沙特东部、阿联酋、阿曼）零起点到 B1 的完整课程。",
      summary: "海湾方言（科威特、巴林、卡塔尔、沙特东部、阿联酋、阿曼）零起点到 B1 的完整课程。本站将原书罗马音转写改写为带完整元音标注的阿拉伯文，英文讲解润色为中文，并按「发音 → 字母 → 21 个单元（含 2 个复习单元）→ 语法总表 → 词汇总表」重整为可逐级展开的学习流程，对话按海湾六国男女声分角色配音。",
      tags: ["海湾方言", "零起点 → B1", "带元音标注", "中文精讲", "已接入"],
      stats: [
        { label: "课程单元", value: "21" },
        { label: "情景对话", value: "246" },
        { label: "词条", value: "2157" },
        { label: "练习题", value: "782" }
      ],
      level: "第 03 册 · 已接入"
    },
    {
      id: "glossika-f1",
      status: "active",
      title_zh: "Glossika 阿语 · 一级",
      title_ar: "الْعَرَبِيَّةُ · الْمُسْتَوَى الْأَوَّل",
      title_original: "Glossika Mass Sentences · English–Arabic (F1)",
      authors: "Glossika 语言学习系统",
      edition: "ENARARE F1 · 1000 句",
      entry: "books/glossika-f1/index.html",
      brief: "1000 句高频句型，中文 / 标准阿语 / 埃及阿语，每句一行。",
      summary: "1000 句高频句型，每句以中文替换原书英文，逐行保留标准阿语与埃及阿语的原书元音标注及罗马音。中文配年轻男声，两种阿语均用原书配套真人录音，点击每行文字即可发音。",
      tags: ["Glossika", "句库 · 1000 句", "标准阿语 + 埃及阿语", "真人配音", "已接入"],
      stats: [
        { label: "单元", value: "20" },
        { label: "例句", value: "1000" },
        { label: "对照语种", value: "3" },
        { label: "真人录音", value: "2000" }
      ],
      level: "第 04 册 · 已接入"
    },
    {
      id: "glossika-f2",
      status: "active",
      title_zh: "Glossika 阿语 · 二级",
      title_ar: "الْعَرَبِيَّةُ · الْمُسْتَوَى الثَّانِي",
      title_original: "Glossika Mass Sentences · English–Arabic (F2)",
      authors: "Glossika 语言学习系统",
      edition: "ENARARE F2 · 1000 句",
      entry: "books/glossika-f2/index.html",
      brief: "1000 句进阶句型，中文 / 标准阿语 / 埃及阿语，每句一行。",
      summary: "1000 句进阶句型，每句以中文替换原书英文，逐行保留标准阿语与埃及阿语的原书元音标注及罗马音。中文配年轻男声，两种阿语均用原书配套真人录音，点击每行文字即可发音。",
      tags: ["Glossika", "句库 · 1000 句", "标准阿语 + 埃及阿语", "真人配音", "已接入"],
      stats: [
        { label: "单元", value: "20" },
        { label: "例句", value: "1000" },
        { label: "对照语种", value: "3" },
        { label: "真人录音", value: "2000" }
      ],
      level: "第 05 册 · 已接入"
    },
    {
      id: "glossika-f3",
      status: "active",
      title_zh: "Glossika 阿语 · 三级",
      title_ar: "الْعَرَبِيَّةُ · الْمُسْتَوَى الثَّالِث",
      title_original: "Glossika Mass Sentences · English–Arabic (F3)",
      authors: "Glossika 语言学习系统",
      edition: "ENARARE F3 · 1000 句",
      entry: "books/glossika-f3/index.html",
      brief: "1000 句高阶表达，中文 / 标准阿语 / 埃及阿语，每句一行。",
      summary: "1000 句高阶表达，每句以中文替换原书英文，逐行保留标准阿语与埃及阿语的原书元音标注及罗马音。中文配年轻男声，两种阿语均用原书配套真人录音，点击每行文字即可发音。",
      tags: ["Glossika", "句库 · 1000 句", "标准阿语 + 埃及阿语", "真人配音", "已接入"],
      stats: [
        { label: "单元", value: "20" },
        { label: "例句", value: "1000" },
        { label: "对照语种", value: "3" },
        { label: "真人录音", value: "2000" }
      ],
      level: "第 06 册 · 已接入"
    }
  ]
};
