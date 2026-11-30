export const sections = [
  { name: 'Projects', path: '/projects/', description: '原创游戏设计与原型开发' },
  { name: 'Research', path: '/research/', description: '商业游戏机制与设计研究' },
  { name: 'Knowledge', path: '/knowledge/', description: '游戏设计概念、方法与技术' },
  { name: 'About', path: '/about/', description: '个人履历' },
] as const;

export const categories = [
  { slug: 'combat-design', title: 'Combat Design', description: '战斗设计' },
  { slug: 'system-design', title: 'System Design', description: '系统设计' },
  { slug: 'design-method', title: 'Design Method', description: '设计方法' },
  { slug: 'technical-understanding', title: 'Technical Understanding', description: '技术理解' },
] as const;

export interface BreadcrumbItem {
  path: string;
  label: string;
}
