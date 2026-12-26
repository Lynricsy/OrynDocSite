// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';
import starlightLinksValidator from 'starlight-links-validator';
import starlightImageZoom from 'starlight-image-zoom';
import starlightOpenAPI, { openAPISidebarGroups } from 'starlight-openapi';
import starlightSidebarTopics from 'starlight-sidebar-topics';
import { topics } from './sidebar.mjs';

export default defineConfig({
	site: 'https://docs.oryn.best',
	integrations: [
		mermaid({ autoTheme: true, enableLog: false }),
		starlight({
			title: 'Oryn 文档',
			locales: { root: { label: '简体中文', lang: 'zh-CN' } },
			logo: {
				light: './src/assets/logo-light.svg',
				dark: './src/assets/logo-dark.svg',
				alt: 'Oryn',
			},
			favicon: '/favicon.svg',
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/Lynricsy/Oryn' }],
			editLink: { baseUrl: 'https://github.com/Lynricsy/OrynDocSite/edit/main/' },
			// Phoenix 构建只取单个 commit，git 时间不可靠
			lastUpdated: false,
			customCss: ['./src/styles/fonts.css', './src/styles/theme.css', './src/styles/layout.css'],
			components: { Footer: './src/components/Footer.astro' },
			plugins: [
				// API 端点页由 starlight-openapi 生成，不在内容集合里，校验器看不到
				starlightLinksValidator({ exclude: ['/reference/api/', '/reference/api/**'] }),
				starlightImageZoom(),
				starlightOpenAPI([
					{
						base: 'reference/api',
						schema: './reference-data/openapi.yaml',
						sidebar: {
							label: 'API 端点',
							collapsed: true,
							operations: { badges: true, labels: 'summary' },
						},
					},
				]),
				starlightSidebarTopics(
					topics.map((t) => (t.id === 'reference' ? { ...t, items: [...t.items, ...openAPISidebarGroups] } : t)),
					// starlight-openapi 生成的概览页不在侧栏里，归到「参考」主题
					{ exclude: ['/'], topics: { reference: ['/reference/api', '/reference/api/**'] } },
				),
			],
		}),
	],
});
