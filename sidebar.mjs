// @ts-check
// 侧栏的主题与分组：站点配置与 scripts/export-oryn.ts 的目录共用一份。

/**
 * 侧栏组：目录下的页面按 frontmatter 的 sidebar.order 排序。
 * @param {string} label
 * @param {string} directory
 */
const group = (label, directory, collapsed = true) => ({
	label,
	collapsed,
	items: [{ autogenerate: { directory } }],
});

export const topics = [
	{
		id: 'guide',
		label: '使用',
		link: '/start/what-is-oryn/',
		icon: /** @type {const} */ ('open-book'),
		items: [
			group('开始', 'start', false),
			group('线程与对话', 'guide/threads'),
			group('工程面板', 'guide/workbench'),
			group('项目', 'guide/projects'),
			group('执行环境', 'guide/environments'),
			group('Agent 配置', 'guide/agent'),
			group('全局助手', 'guide/assistant'),
			group('自动化与集成', 'guide/automation'),
			group('Artifacts 与视图', 'guide/artifacts'),
			group('Boxes', 'guide/boxes'),
			group('客户端', 'guide/clients'),
		],
	},
	{
		id: 'admin',
		label: '部署与运维',
		link: '/admin/overview/',
		icon: /** @type {const} */ ('setting'),
		items: [
			'admin/overview',
			group('基础部署', 'admin/install'),
			group('执行后端', 'admin/backends'),
			group('可选组件', 'admin/components'),
			group('运维', 'admin/operations'),
			group('安全模型', 'security'),
		],
	},
	{
		id: 'reference',
		label: '参考',
		link: '/reference/',
		icon: /** @type {const} */ ('document'),
		items: [
			'reference',
			group('命令行', 'reference/cli'),
			group('配置文件', 'reference/config'),
			group('项目文件', 'reference/project-files'),
			group('界面', 'reference/ui'),
			'reference/env-vars',
			'reference/glossary',
			'reference/api-guide',
		],
	},
];
