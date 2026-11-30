import type { PublishedPage } from './content.ts';

export type ArchivePage = Extract<PublishedPage, { kind: 'archive' }>;
export type DocumentPage = Extract<PublishedPage, { kind: 'document' }>;

export interface ArchiveRecord {
  archive: ArchivePage;
  documents: DocumentPage[];
}

export const projectStages = {
  concept: '概念阶段',
  prototype: '原型阶段',
  'in-development': '开发中',
  completed: '已完成',
};

const documentTypeNames = new Map([
  ['design-document', '设计文档'],
  ['combat-design', '战斗设计'],
  ['system-design', '系统设计'],
  ['implementation', '技术实现'],
  ['devlog', '开发日志'],
  ['retrospective', '项目复盘'],
  ['overview', '整体拆解'],
  ['combat-analysis', '战斗拆解'],
  ['system-analysis', '系统拆解'],
  ['topic', '研究专题'],
  ['mechanic-analysis', '机制分析'],
  ['research-summary', '研究总结'],
]);

export function documentTypeLabel(type: string): string {
  return documentTypeNames.get(type) ?? type;
}

export function groupDocuments(documents: DocumentPage[]): Map<string, DocumentPage[]> {
  const groups = new Map<string, DocumentPage[]>();
  for (const document of documents) {
    const type = document.metadata.type;
    const group = groups.get(type);
    if (group) group.push(document);
    else groups.set(type, [document]);
  }
  return groups;
}
