import { localePath } from "@/lib/i18n";
import { sitePaths } from "@/lib/page-index";
import { absUrl } from "@/lib/seo";
import { brand } from "@/lib/site";

/** Plain-text site summary for AI assistants (llms.txt convention). Static; lists built pages only. */
export function GET() {
  const paths = sitePaths();
  const lines = [
    `# ${brand.name.en} ${brand.tagline.en}`,
    "",
    `> ${brand.seo.description.en}`,
    "",
    `Hindi is the default language (${absUrl("/")}); English pages live under ${absUrl("/en")}.`,
    "",
    "## Pages",
    ...paths.map((p) => `- ${absUrl(localePath("hi", p))} (English: ${absUrl(localePath("en", p))})`),
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
