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
}
