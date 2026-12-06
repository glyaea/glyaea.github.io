const rendererModules = Promise.all([
	import("https://esm.sh/remark@15.0.1?bundle"),
	import("https://esm.sh/remark-gfm@4.0.1?bundle"),
	import("https://esm.sh/remark-math@6.0.0?bundle"),
	import("https://esm.sh/remark-rehype@11.1.2?bundle"),
	import("https://esm.sh/rehype-mathjax@7.1.0?bundle"),
	import("https://esm.sh/rehype-stringify@10.0.1?bundle"),
	import("https://esm.sh/smartquotes@2.3.2?bundle")
]);

const postFile = /^\d{4}-\d{2}-\d{2}\.md$/;
const id = new URLSearchParams(location.search).get("id");
const filename = `${id}.md`;
const post = postFile.test(filename) ? await fetch(`/posts/${filename}`).catch(() => null) : null;

if (post?.ok) {
	const [
		{ remark },
		{ default: remarkGfm },
		{ default: remarkMath },
		{ default: remarkRehype },
		{ default: rehypeMathjax },
		{ default: rehypeStringify },
		{ default: smartquotes }
	] = await rendererModules;

	const markdown = (await post.text())
		.replaceAll("\\(", "$")
		.replaceAll("\\)", "$")
		.replaceAll("\\[", () => "$$$$")
		.replaceAll("\\]", () => "$$$$");

	document.body.innerHTML = String(
		await remark()
			.use(remarkGfm)
			.use(remarkMath)
			.use(remarkRehype)
			.use(rehypeMathjax)
			.use(rehypeStringify)
			.process(markdown)
	);
	smartquotes(document.body);
} else {
	document.head.append(Object.assign(document.createElement("script"), {
		type: "speculationrules",
		textContent: '{ "prerender": [{ "source": "document", "eagerness": "eager" }] }'
	}));

	const list = document.querySelector("dl");
	try {
		const published = location.hostname === "glyaea.github.io";
		const listing = await fetch(published
			? "https://api.github.com/repos/glyaea/glyaea.github.io/contents/posts?ref=main"
			: "/posts/");
		if (!listing.ok) throw new Error();
		let names;
		if (published) {
			const entries = await listing.json();
			names = entries.filter(entry => entry.type === "file").map(entry => entry.name);
		} else {
			const directory = new DOMParser().parseFromString(await listing.text(), "text/html");
			names = Array.from(directory.links, link => link.getAttribute("href"));
		}

		const files = names.filter(name => postFile.test(name)).sort().reverse();
		await Promise.allSettled(files.map(async name => {
			const date = name.slice(0, -3);
			const term = list.appendChild(document.createElement("dt"));
			const link = term.appendChild(document.createElement("a"));
			link.href = `/?id=${date}`;
			link.textContent = date;
			list.appendChild(document.createElement("dd")).textContent = date;

			const source = await fetch(`/posts/${name}`);
			if (source.ok) {
				const markdown = await source.text();
				link.textContent = markdown.match(/^#[ \t]+(.+)$/m)?.[1].trim() || date;
			}
		}));
	} catch {
		list.replaceWith("Could not load the post list.");
	}
}
