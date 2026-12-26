// 把全部页面导出成纯 Markdown，写进 Oryn 仓库的 internal/coord/userdocs/，供全局助手的 oryn-docs 技能内嵌。
// 用法：bun run export:oryn；整目录重写，Oryn 里直接改过、还没补回本站的内容会被冲掉，所以有未提交改动时拒绝执行（--allow-dirty 跳过）。
import { Glob } from 'bun';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parse } from 'yaml';
import { topics } from '../sidebar.mjs';
import { requirements } from '../src/data/requirements';
import { assertClean, orynRepo, readLock, siteRoot } from './lib/oryn';

const site = 'https://docs.oryn.best';
const outRel = 'internal/coord/userdocs';
const outDir = join(orynRepo, outRel);
const docsDir = join(siteRoot, 'src/content/docs');

interface Page {
	/** 导出后的相对路径，如 guide/agent/roles.md */
	file: string;
	/** 站内地址，如 /guide/agent/roles/ */
	url: string;
	title: string;
	order: number;
	front: Record<string, any>;
	body: string;
}

const pages = new Map<string, Page>();
for (const path of new Glob('**/*.{md,mdx}').scanSync(docsDir)) {
	const text = readFileSync(join(docsDir, path), 'utf8');
	const m = text.match(/^---\n([\s\S]*?)\n---\n/);
	if (!m) throw new Error(`${path}: 缺少 frontmatter`);
	const front = parse(m[1]) as Record<string, any>;
	const slug = path.replace(/\.mdx?$/, '').replace(/(^|\/)index$/, '');
	const url = slug ? `/${slug}/` : '/';
	pages.set(url, {
		file: path.replace(/\.mdx$/, '.md'),
		url,
		title: front.title,
		order: front.sidebar?.order ?? Number.MAX_VALUE,
		front,
		body: text.slice(m[0].length),
	});
}

/** 站内地址改成技能内链接；没有打包的页面（API 端点）给线上地址。 */
function link(href: string): string {
	const [path, hash] = href.split('#');
	const page = pages.get(path.endsWith('/') ? path : `${path}/`);
	if (!page) return `${site}${href}`;
	return `skill://oryn-docs/${page.file}${hash === undefined ? '' : `#${hash}`}`;
}

const attr = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];

/** 去掉 MDX 组件与站点专用写法；代码块原样保留。 */
function plain(page: Page): string {
	const out: string[] = [];
	let fence = '';
	let aside = false;
	const push = (line: string) => out.push(aside ? (line ? `> ${line}` : '>') : line);
	const blank = () => {
		if (out.length > 0 && !/^(>\s*)?$/.test(out[out.length - 1])) push('');
	};
	for (const line of page.body.split('\n')) {
		const mark = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
		if (fence || mark) {
			if (!fence) fence = mark!;
			else if (mark?.startsWith(fence) && line.trim() === mark) fence = '';
			push(line);
			continue;
		}
		const text = line.trim();
		if (/^import .+ from '.+';$/.test(text) || /^<!--.*-->$/.test(text)) continue;
		if (/^<\/?(Steps|CardGrid|div)\b[^>]*>$/.test(text)) continue;
		if (text.startsWith('<Aside')) {
			const title = attr(text, 'title') ?? (attr(text, 'type') === 'caution' ? '警告' : '注意');
			aside = true;
			push(`**${title}**`);
			push('');
			continue;
		}
		if (text === '</Aside>') {
			while (out[out.length - 1] === '>') out.pop();
			aside = false;
			continue;
		}
		if (text.startsWith('<Requires')) {
			const items = [...text.matchAll(/'([^']+)'/g)].map(([, id]) => {
				const item = requirements[id];
				if (!item) throw new Error(`${page.file}: 未登记的前置组件「${id}」`);
				return `[${item.name}](${link(item.href)})`;
			});
			push(`> **需要先启用**：本页的功能依赖下列组件，需由管理员先启用：${items.join('、')}。`);
			continue;
		}
		if (text.startsWith('<Shot')) {
			push(`［截图：${attr(text, 'alt')}］`);
			continue;
		}
		if (text.startsWith('<LinkCard')) {
			push(`- [${attr(text, 'title')}](${link(attr(text, 'href')!)})：${attr(text, 'description')}`);
			continue;
		}
		if (/^<\/?[A-Z]/.test(text)) throw new Error(`${page.file}: 不认识的组件 ${text}`);
		if (text === '') blank();
		else push(line.replace(/\]\((\/[^)\s]*)\)/g, (_, href) => `](${link(href)})`).replace(/\\([<{}])/g, '$1'));
	}
	return out.join('\n').trim();
}

function render(page: Page): string {
	const parts = [`# ${page.title}`, page.front.description];
	const hero = page.front.hero;
	if (hero) {
		parts.push(hero.tagline);
		parts.push(hero.actions.map((a: { text: string; link: string }) => `- [${a.text}](${link(a.link)})`).join('\n'));
	}
	parts.push(`在线版（带截图）：${site}${page.url}`, plain(page));
	return `${parts.join('\n\n')}\n`;
}

/** 目录与侧栏同序；侧栏里没有的页面归到「其他」。 */
function toc(): string {
	const listed = new Set<Page>();
	const entry = (page: Page) => {
		listed.add(page);
		return `- [${page.title}](${link(page.url)})`;
	};
	const lock = readLock();
	const blocks = [`文档对应 Oryn ${lock.describe}（${lock.commit.slice(0, 12)}）。`];
	for (const topic of topics) {
		blocks.push(`## ${topic.label}`);
		let loose: string[] = [];
		const flush = () => {
			if (loose.length > 0) blocks.push(loose.join('\n'));
			loose = [];
		};
		for (const item of topic.items) {
			if (typeof item === 'string') {
				const page = pages.get(`/${item}/`);
				if (!page) throw new Error(`侧栏里的页面不存在：${item}`);
				loose.push(entry(page));
				continue;
			}
			flush();
			const prefix = `/${item.items[0].autogenerate.directory}/`;
			const inside = [...pages.values()]
				.filter((p) => p.url.startsWith(prefix))
				.sort((a, b) => a.order - b.order || (a.url < b.url ? -1 : 1));
			blocks.push(`### ${item.label}`, inside.map(entry).join('\n'));
		}
		flush();
	}
	const rest = [...pages.values()].filter((p) => !listed.has(p)).sort((a, b) => a.order - b.order || (a.url < b.url ? -1 : 1));
	if (rest.length > 0) blocks.push('## 其他', rest.map(entry).join('\n'));
	return `${blocks.join('\n\n')}\n`;
}

assertClean([outRel], process.argv.includes('--allow-dirty'));
const files = new Map([...pages.values()].map((p) => [p.file, render(p)]));
files.set('toc.md', toc());
rmSync(outDir, { recursive: true, force: true });
for (const [file, text] of files) {
	mkdirSync(dirname(join(outDir, file)), { recursive: true });
	writeFileSync(join(outDir, file), text);
}
console.log(`已导出 ${pages.size} 页到 ${outDir}`);
