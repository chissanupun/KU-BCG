/**
 * Some KU Forest records were scraped with the entire search-result line stuffed into `title`:
 *   "เตาผลิตถ่านชีวภาพ... (2010) นักวิจัย: Dr.Orasa Suksawang, Associate Professor , ประเภท:"
 *   "(วิจัย/สิ่งประดิษฐ์) โครงการ... (2020) ผลงาน:... นักวิจัย: ... Doner:..."
 *
 * This extracts a clean display title and recovers year, authors, work and funding when those
 * dedicated fields are absent, leaving normal titles untouched.
 */
export type ParsedScrapedTitle = {
  title: string;
  year?: string;
  authors?: string[];
  work?: string;
  funding?: string;
};

const SCRAPED_MARKER = /\s*(?:ผลงาน:|นักวิจัย:|,\s*ประเภท:|Doner:)/;

export function parseScrapedTitle(raw: string): ParsedScrapedTitle {
  const input = raw.trim();
  if (!input || !SCRAPED_MARKER.test(input)) return { title: input };

  const firstIdx = input.search(SCRAPED_MARKER);
  let head = input.slice(0, firstIdx).trim();
  const tail = input.slice(firstIdx);

  let year: string | undefined;
  const yearMatch = head.match(/\s*\((\d{4})\)\s*$/);
  if (yearMatch) {
    year = yearMatch[1];
    head = head.slice(0, yearMatch.index).trim();
  }

  const workMatch = tail.match(/ผลงาน:\s*([\s\S]*?)(?=\s+นักวิจัย:|\s+Doner:|,\s*ประเภท:|$)/);
  const work = workMatch?.[1]?.trim() || undefined;

  const researcherMatch = tail.match(/นักวิจัย:\s*([\s\S]*?)(?=\s*,\s*ประเภท:|\s+Doner:|$)/);
  const authors = researcherMatch?.[1]
    ? researcherMatch[1]
        .split(/\s+,\s+/)
        .map((s) => s.replace(/^,\s*|,\s*$/g, "").trim())
        .filter(Boolean)
    : undefined;

  const donerMatch = tail.match(/Doner:\s*([\s\S]*?)$/);
  const funding = donerMatch?.[1]?.trim() || undefined;

  return {
    title: head || input,
    year,
    authors: authors?.length ? authors : undefined,
    work,
    funding,
  };
}
