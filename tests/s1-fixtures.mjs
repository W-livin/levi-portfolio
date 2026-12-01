import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

// Synthetic content for local verification only. Never write these files into content/.
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);

function archive(slug, title, fields) {
  return `title: ${title}
slug: ${slug}
description: Local verification fixture only.
genre: Synthetic
disciplines: [Combat Design]
${fields}
`;
}

function project(slug, title, order, status = 'published') {
  return archive(slug, title, `roles: [Local verifier]
projectStatus: prototype
order: ${order}
status: ${status}`);
}

function document(owner, slug, title, body, {
  status = 'published', type = 'combat-analysis', order = 100,
  description = 'Local Markdown verification fixture only.', updatedAt,
} = {}) {
  return `---
title: ${title}
slug: ${slug}
description: ${description}
owner: ${owner}
type: ${type}
order: ${order}
status: ${status}${updatedAt ? '\nupdatedAt: ' + updatedAt : ''}
---

${body}
`;
}

function knowledge(slug, title, body, { status = 'published', category = 'combat-design', englishTitle, description, tags, order = 100 } = {}) {
  return `---
title: ${title}
slug: ${slug}
category: ${category}
order: ${order}${englishTitle ? '\nenglishTitle: ' + englishTitle : ''}${description ? '\ndescription: ' + description : ''}
${tags ? `tags: ${JSON.stringify(tags)}\n` : ''}status: ${status}
---

${body}
`;
}

export const visibleGame = 'research/sifu/index.yaml';
export const visibleDocument = 'research/sifu/combat/posture-system.md';
export const documentRoute = '/research/sifu/posture-system/';
export const knowledgeRoute = '/knowledge/combat-design/input-buffering/';
export const visibleMediaRoute = '/media/research/sifu/assets/verification-cover.png';
export const projectMediaRoute = '/media/projects/order-alpha/assets/verification-project.png';
export const gifRoute = '/media/research/sifu/assets/reading-states.gif';
export const pdfRoute = '/media/research/sifu/assets/reading-check.pdf';
export const resumeRoute = '/media/about/assets/sample-resume.pdf';
export const videoUrl = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
export const archiveBodyMarker = 'archivefixturebodyonly';

export const privateTokens = [
  'draftprojecttoken', 'draftgametoken', 'draftdocumenttoken', 'draftwordtoken', 'hiddenchildtoken',
  'localdrafttoken', 'draftsectiontoken',
];

export const privateRoutes = [
  '/projects/private-prototype/',
  '/research/sifu/draft-note/',
  '/research/sifu/sections/unpublished/',
  '/research/private-game/',
  '/research/private-game/hidden-child/',
  '/knowledge/combat-design/draft-word/',
  '/knowledge/combat-design/local-draft/',
  '/media/projects/private-prototype/assets/private-cover.png',
  '/media/research/sifu/assets/draft-document.png',
  '/media/research/private-game/assets/hidden-child.png',
  '/media/research/sifu/assets/unreferenced.png',
];

export const fixtureFiles = {
  'projects/order-last/index.yaml': project('order-last', 'Fixture Order Last', 20),
  'projects/order-beta/index.yaml': project('order-beta', 'Fixture Order Beta', 10),
  'projects/order-alpha/index.yaml': `${project('order-alpha', 'Fixture Order Alpha', 10)}cover: assets/verification-project.png
coverAlt: Local project fixture image
tools: [Local fixture tool]
overview: Portfolio verification overview token
links:
  - label: Fixture video
    url: https://example.com/fixture-video
    kind: video
  - label: Fixture reference
    url: https://example.com/fixture-reference
    kind: reference
`,
  'projects/order-alpha/assets/verification-project.png': png,
  'projects/order-alpha/combat/z-last.md': document('order-alpha', 'z-last', 'Fixture Last Combat',
    `## 输入约定\n\n在这份本地策划案样稿中，一次操作依次经历接收、判断、执行。可参阅[输入缓冲](${knowledgeRoute}#input-basics)。\n\n## 检查结果\n\n构建校验标记：\`${archiveBodyMarker}\`。`,
    { type: 'combat-design', order: 20 }),
  'projects/order-alpha/combat/b-tie.md': document('order-alpha', 'b-tie', 'Fixture Second Combat',
    'Local verification fixture.', { type: 'combat-design', order: 10 }),
  'projects/order-alpha/combat/a-first.md': document('order-alpha', 'a-first', 'Fixture First Combat',
    'Local verification fixture.', { type: 'combat-design', order: 10 }),
  'projects/order-alpha/system/system-note.md': document('order-alpha', 'system-note', 'Fixture System Note',
    'Local verification fixture.', { type: 'system-design', order: 1 }),
  'projects/private-prototype/index.yaml': `${project('private-prototype', 'draftprojecttoken', 5, 'draft')}cover: assets/private-cover.png
coverAlt: Local draft asset
`,
  'projects/private-prototype/assets/private-cover.png': png,
  [visibleGame]: archive('sifu', 'SIFU Local Fixture', `cover: assets/verification-cover.png
coverAlt: 接收输入、判断条件与执行动作的示意图
overview: Research verification overview token
sections:
  - slug: art-analysis
    title: 美术分析
    order: 5
  - slug: unpublished
    title: draftsectiontoken
status: published`),
  [visibleDocument]: document('sifu', 'posture-system', '架势与动作阶段 · 阅读样稿', `## 阅读目标

这是一份本地排版样稿。文中的架势、动作取消、Input Buffering 和 Boss 用作检索与阅读示例。阶段与流程为演示而设，未使用游戏实测数据。

![接收输入、判断条件与执行动作的示意图](../assets/verification-cover.png)

## Action Steps

从[输入缓冲](${knowledgeRoute}#input-basics)可以进入知识词条的指定章节。复制[本节链接](#action-steps)可以重新打开这段内容。

| 阶段 | 输入记录 | 示例条件 | 下一阶段 | 观察点 |
| --- | --- | --- | --- | --- |
| Startup | 接收 | 尚未确认 | 判断 | 保留按下顺序 |
| Active | 判断 | 条件满足 | 执行 | 对照事件顺序 |
| Recovery | 结束 | 流程完成 | 等待 | 核对最后一条记录 |

### 记录方式

把每次输入的时间记为 $t_i$，相邻两次输入的间隔是 $t_{i+1}-t_i$。这个表示法用来说明如何阅读记录。

\`\`\`js
const steps = ["receive-input", "check-condition", "apply-action"];
const trace = steps.map((step, index) => ({ sequence: index + 1, step }));
\`\`\`

## 状态流程

三个节点对应接收、判断与执行。窄屏可横向查看完整图，也可展开下方的流程图源码。

\`\`\`mermaid
flowchart LR
    accTitle: 输入状态示意
    accDescr: 从接收输入，经条件判断，到执行动作。
    A[接收输入] --> B{条件满足}
    B -->|是| C[执行动作]
    B -->|否| A
\`\`\`

### 记录方式

![三个示例状态依次高亮](../assets/reading-states.gif)

图中 A、B、C 依次亮起。此 GIF 与 PDF 附件均为本地验收制作。

## 资料与附件

- [下载一页阅读检查单（PDF）](../assets/reading-check.pdf)
- [打开示例视频（MDN，MP4）](${videoUrl})

<script>window.fixtureUnsafeMarker = true</script>`, {
    description: '本地验收用文档，可试读章节、切换同级文章并打开附件。',
    updatedAt: '2026-11-30',
  }),
  'research/sifu/combat/draft-note.md': document('sifu', 'draft-note', 'draftdocumenttoken',
    '![Local draft asset](../assets/draft-document.png)', { status: 'draft' }),
  'research/sifu/system/system-note.md': document('sifu', 'system-note', 'Fixture Research System',
    'Local verification fixture.', { type: 'system-analysis', order: 1 }),
  'research/sifu/art/visual-mood.md': document('sifu', 'visual-mood', '氛围与色彩',
    'Local verification fixture.', { type: 'art-analysis', order: 20 }),
  'research/sifu/art/notes/materials.md': document('sifu', 'materials', '材质观察笔记',
    'Local verification fixture.', { type: 'art-analysis', order: 10 }),
  'research/sifu/art/unpublished-note.md': document('sifu', 'unpublished-note', 'draftsectiontoken',
    'Local verification fixture.', { status: 'draft', type: 'unpublished' }),
  'research/sifu/assets/verification-cover.png': await readFile(new URL('./assets/reading-sequence.png', import.meta.url)),
  'research/sifu/assets/reading-states.gif': await readFile(new URL('./assets/reading-states.gif', import.meta.url)),
  'research/sifu/assets/reading-check.pdf': await readFile(new URL('./assets/reading-check.pdf', import.meta.url)),
  'research/sifu/assets/draft-document.png': png,
  'research/sifu/assets/unreferenced.png': png,
  'research/no-cover/index.yaml': archive('no-cover', 'Fixture Research No Cover', 'status: published'),
  'research/private-game/index.yaml': archive('private-game', 'draftgametoken', 'status: draft'),
  'research/private-game/combat/hidden-child.md': document('private-game', 'hidden-child', 'hiddenchildtoken',
    '![Local hidden child asset](../assets/hidden-child.png)'),
  'research/private-game/assets/hidden-child.png': png,
  'knowledge/combat-design/input-buffering.md': knowledge('input-buffering', '输入缓冲',
    '## Input Basics\n\n这份本地词条用两次相邻输入演示记录和读取的顺序。', {
      englishTitle: 'Input Buffering', description: '用输入记录说明何时接受、保留和执行一次操作。', order: 20,
    }),
  'knowledge/combat-design/observation-window.md': knowledge('observation-window', '观察窗口',
    '本地短词条，用来检查省略英文名和摘要时的阅读效果。', { order: 10 }),
  'knowledge/system-design/resource-log.md': knowledge('resource-log', '资源收支记录',
    '## 记录顺序\n\n先登记来源，再登记支出，最后核对剩余值。此条目仅用于本地验收。', {
      category: 'system-design', englishTitle: 'Resource Ledger', description: '以一条样例记录表示资源来源、消耗和结余。',
      tags: ['resourcefixturetag'],
    }),
  'knowledge/design-method/test-notes.md': knowledge('test-notes', '原型观察笔记',
    '记录可观察的操作、预期结果与实际结果。此条目仅用于本地验收。', { category: 'design-method' }),
  'knowledge/combat-design/draft-word.md': knowledge('draft-word', 'draftwordtoken',
    'This entry must stay private.', { status: 'draft' }),
  '_drafts/knowledge/combat-design/local-draft.md': knowledge('local-draft', 'localdrafttoken',
    'Published status does not override local isolation.'),
  'about/profile.yaml': `displayName: 本地履历样稿
englishTitle: Local Verification Fixture
title: 履历展示样例
description: 本页资料均为本地验收样例。
careerDirection: 示例方向 · 玩法设计
education:
  - school: 教育经历示例
    major: 示例专业
    period: 样例学期
skills: [原型记录示例, 设计文档示例]
projectLinks:
  - { label: 项目档案样稿, url: /projects/order-alpha/, kind: project }
  - { label: 研究资料样稿, url: /research/sifu/, kind: research }
resume: assets/sample-resume.pdf
contacts:
  - { label: 样稿联络说明, url: '#联络说明', kind: reference }
status: published
`,
  'about/assets/sample-resume.pdf': await readFile(new URL('./assets/sample-resume.pdf', import.meta.url)),
  'about/gaming-experience.yaml': `- title: 样例 B
  genre: 测试场景
  experience: 此项演示省略时长和研究链接时的显示。
  order: 20
- title: 样例 A
  genre: 测试场景
  playtime: 0
  experience: 本条仅演示从游戏经历跳到一篇已发布的研究样稿。
  researchLink: /research/sifu/posture-system/#action-steps
  order: 10
`,
  'about/self-assessment.md': '此段演示以 Markdown 维护自评。正式内容由本人确认。\n\n### 联络说明\n\n此本地入口演示联系方式跳转。\n',
  'about/career-plan.md': '此段演示职业规划分区，可返回[联络说明](#联络说明)。\n',
};

export const invalidFixtures = [
  {
    name: 'invalid status field',
    path: visibleGame,
    contents: fixtureFiles[visibleGame].replace('status: published', 'status: not-valid'),
    details: /内容结构无效.*status|status.*draft.*published/isu,
  },
  {
    name: 'duplicate document slug',
    path: 'research/sifu/system/duplicate.md',
    contents: document('sifu', 'posture-system', 'Duplicate verification entry', 'Local fixture.'),
    details: /posture-system.*(?:duplicate|重复)|(?:duplicate|重复).*posture-system/isu,
  },
  {
    name: 'document owner mismatch',
    path: visibleDocument,
    contents: fixtureFiles[visibleDocument].replace('owner: sifu', 'owner: wrong-game'),
    details: /\bowner\b/iu,
  },
  {
    name: 'missing public link target',
    path: visibleDocument,
    contents: `${fixtureFiles[visibleDocument]}\n[missing](/knowledge/combat-design/missing-target/)\n`,
    details: /missing-target/iu,
  },
  {
    name: 'link to unpublished target',
    path: visibleDocument,
    contents: `${fixtureFiles[visibleDocument]}\n[unpublished](/knowledge/combat-design/draft-word/)\n`,
    details: /draft-word/iu,
  },
  {
    name: 'disallowed protocol',
    path: visibleDocument,
    contents: `${fixtureFiles[visibleDocument]}\n[unsafe](javascript:alert(1))\n`,
    details: /只允许 HTTP/iu,
  },
  {
    name: 'missing heading anchor',
    path: visibleDocument,
    contents: `${fixtureFiles[visibleDocument]}\n[missing heading](#no-such-heading)\n`,
    details: /no-such-heading/iu,
  },
];

export async function writeFixture(root, path, contents) {
  const file = join(root, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, contents);
  return file;
}
