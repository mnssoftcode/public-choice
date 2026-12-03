import { Injectable } from '@nestjs/common';

const WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php';
const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
const USER_AGENT = 'PublicChoice/1.0 (contact: public-choice-enrichment)';
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_RETRIES = 2;
const MAX_SEARCH_RESULTS = 20;

type WikiImageInfo = {
  thumburl?: string;
  url?: string;
  descriptionurl?: string;
  extmetadata?: Record<string, { value?: string }>;
};

type WikiPage = {
  pageid?: number;
  title?: string;
  missing?: boolean;
  extract?: string;
  pageimage?: string;
  thumbnail?: { source?: string };
  original?: { source?: string };
  pageprops?: { disambiguation?: string };
  categories?: Array<{ title: string }>;
  imageinfo?: WikiImageInfo[];
};

type ApiResponse = {
  query?: {
    search?: Array<{ title: string; snippet?: string }>;
    pages?: WikiPage[] | Record<string, WikiPage>;
  };
};

export type ImageMetadata = {
  imageUrl: string;
  imageOriginalUrl: string | null;
  imageSource: string;
  imageAuthor: string | null;
  imageLicense: string | null;
  imageLicenseUrl: string | null;
  imageSourcePageUrl: string | null;
  imageAttribution: string | null;
};

export type EnrichmentResult = {
  found: boolean;
  bio: string | null;
  articleUrl: string | null;
  image: ImageMetadata | null;
};

type Candidate = {
  page: WikiPage;
  score: number;
  exactTitle: boolean;
  categoryMatch: boolean;
};

class TransientWikimediaError extends Error {}

function normalise(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function truncate(value: string, length: number): string {
  if (value.length <= length) return value;
  const lastSentence = value.lastIndexOf('.', length - 1);
  return (lastSentence > length / 2
    ? value.slice(0, lastSentence + 1)
    : value.slice(0, length - 1)
  ).trim();
}

function cleanMetadata(value?: string): string | null {
  const cleaned = (value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_match, code: string) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || null;
}

function pagesFrom(result: ApiResponse): WikiPage[] {
  const pages = result.query?.pages;
  if (!pages) return [];
  return Array.isArray(pages) ? pages : Object.values(pages);
}

function articleUrl(title: string): string {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
}

/**
 * Match category labels and slugs used by Public Choice. Keep this deliberately
 * broad: category relevance is a ranking signal, not proof of identity.
 */
function categoryKeywords(categoryName?: string | null): string[] {
  const category = normalise(categoryName ?? '');
  if (!category) return [];

  const groups: Array<[string[], string[]]> = [
    [['actor', 'actress', 'actors'], ['actor', 'actress', 'film actor', 'television actor', 'film', 'television']],
    [['comedian', 'comedians', 'comedy'], ['comedian', 'comedy', 'stand up', 'stand up comedian', 'comic', 'television host']],
    [['cricketer', 'cricketers', 'cricket'], ['cricketer', 'cricket']],
    [['footballer', 'footballers', 'football'], ['footballer', 'football', 'soccer']],
    [['athlete', 'athletes', 'olympian', 'olympians'], ['athlete', 'olympic', 'sports', 'sport shooter', 'boxer', 'wrestler', 'badminton']],
    [['entrepreneur', 'entrepreneurs', 'business', 'business leader'], ['entrepreneur', 'businessperson', 'businessman', 'businesswoman', 'industrialist', 'founder', 'co founder', 'business executive']],
    [['politician', 'politicians'], ['politician', 'politics', 'political', 'minister', 'president', 'chief minister']],
    [['singer', 'singers', 'musician', 'musicians'], ['singer', 'musician', 'vocalist', 'rapper', 'songwriter', 'composer', 'music']],
    [['youtuber', 'youtubers', 'creator', 'creators'], ['youtuber', 'youtube', 'content creator', 'video blogger', 'vlogger', 'streamer', 'internet personality']],
    [['influencer', 'influencers', 'social media'], ['social media', 'influencer', 'content creator', 'internet personality', 'blogger']],
  ];

  for (const [labels, keywords] of groups) {
    if (labels.some((label) => category.includes(normalise(label)))) return keywords;
  }

  return category.split(' ').filter((word) => word.length > 3);
}

function categoryEvidence(page: WikiPage, keywords: string[]): boolean {
  if (keywords.length === 0) return false;
  const searchable = normalise(
    [page.extract ?? '', ...(page.categories ?? []).map((category) => category.title)].join(' '),
  );
  return keywords.some((keyword) => searchable.includes(normalise(keyword)));
}

function scoreCandidate(name: string, page: WikiPage, keywords: string[]): Candidate {
  const requested = normalise(name);
  const title = normalise(page.title ?? '');
  const requestedWords = requested.split(' ').filter(Boolean);
  const titleWords = new Set(title.split(' ').filter(Boolean));
  const matchedWords = requestedWords.filter((word) => titleWords.has(word)).length;
  const wordCoverage = requestedWords.length ? matchedWords / requestedWords.length : 0;
  const exactTitle = title === requested;
  const categoryMatch = categoryEvidence(page, keywords);

  let score = 0;
  if (exactTitle) score = 100;
  else if (title.startsWith(`${requested} `)) score = 88;
  else if (wordCoverage === 1 && requestedWords.length > 0) score = 82;
  else score = Math.round(wordCoverage * 65);

  if (categoryMatch) score += 22;
  if (page.pageprops?.disambiguation !== undefined) score -= 200;
  if (page.missing) score -= 200;

  return { page, score, exactTitle, categoryMatch };
}

@Injectable()
export class WikimediaService {
  private async request(endpoint: string, params: URLSearchParams): Promise<ApiResponse> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        const response = await fetch(`${endpoint}?${params.toString()}`, {
          headers: { 'User-Agent': USER_AGENT },
          signal: controller.signal,
        });

        if (response.ok) return (await response.json()) as ApiResponse;
        if (response.status !== 429 && response.status < 500) {
          throw new Error(`Wikimedia API returned HTTP ${response.status}.`);
        }
        lastError = new TransientWikimediaError(`Wikimedia API returned HTTP ${response.status}.`);
      } catch (error) {
        if (error instanceof TransientWikimediaError) lastError = error;
        else if (error instanceof Error && error.name === 'AbortError') {
          lastError = new TransientWikimediaError('Wikimedia request timed out.');
        } else if (error instanceof Error) {
          lastError = new TransientWikimediaError(error.message);
        } else lastError = new TransientWikimediaError('Unknown Wikimedia request failure.');
      } finally {
        clearTimeout(timeout);
      }

      if (attempt < MAX_RETRIES) {
        await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
      }
    }

    throw lastError ?? new TransientWikimediaError('Wikimedia request failed.');
  }

  private async searchArticleTitles(name: string, keywords: string[]): Promise<string[]> {
    const queries = [name];
    if (keywords.length > 0) queries.push(`${name} ${keywords.slice(0, 3).join(' OR ')}`);

    const results = await Promise.all(
      queries.map((query) =>
        this.request(
          WIKIPEDIA_API,
          new URLSearchParams({
            action: 'query',
            list: 'search',
            srsearch: query,
            srnamespace: '0',
            srlimit: String(MAX_SEARCH_RESULTS),
            format: 'json',
            formatversion: '2',
          }),
        ),
      ),
    );

    const seen = new Set<string>();
    const titles: string[] = [];
    for (const result of results) {
      for (const item of result.query?.search ?? []) {
        const key = normalise(item.title);
        if (key && !seen.has(key)) {
          seen.add(key);
          titles.push(item.title);
        }
      }
    }
    return titles.slice(0, MAX_SEARCH_RESULTS);
  }

  private async findBestArticle(
    name: string,
    categoryName?: string | null,
  ): Promise<WikiPage | null> {
    const keywords = categoryKeywords(categoryName);
    const titles = await this.searchArticleTitles(name, keywords);
    if (titles.length === 0) return null;

    const result = await this.request(
      WIKIPEDIA_API,
      new URLSearchParams({
        action: 'query',
        titles: titles.join('|'),
        prop: 'extracts|pageimages|pageprops|categories',
        exintro: '1',
        explaintext: '1',
        exchars: '2500',
        piprop: 'original|thumbnail|name',
        pithumbsize: '600',
        cllimit: 'max',
        clshow: '!hidden',
        format: 'json',
        formatversion: '2',
      }),
    );

    const candidates = pagesFrom(result)
      .filter((page) => page.title && !page.missing && page.pageprops?.disambiguation === undefined)
      .map((page) => scoreCandidate(name, page, keywords))
      .sort((a, b) => b.score - a.score);

    if (candidates.length === 0) return null;
    const best = candidates[0];
    const second = candidates[1];

    // Exact title matches still need to agree with the requested category when
    // category evidence is available; this helps prevent same-name mix-ups.
    if (best.exactTitle) {
      if (keywords.length > 0 && !best.categoryMatch) return null;
      return best.page;
    }

    // Non-exact matches need both strong title similarity and category evidence.
    // This avoids attaching a namesake's biography or portrait to a proposal.
    if (!best.categoryMatch || best.score < 95) return null;

    // If two non-exact candidates are nearly tied, identity is ambiguous.
    if (second && !second.exactTitle && second.categoryMatch && best.score - second.score < 8) {
      return null;
    }

    return best.page;
  }

  private async getCommonsImage(fileTitle: string): Promise<ImageMetadata | null> {
    const result = await this.request(
      COMMONS_API,
      new URLSearchParams({
        action: 'query',
        titles: fileTitle,
        prop: 'imageinfo',
        iiprop: 'url|extmetadata',
        iiurlwidth: '600',
        format: 'json',
        formatversion: '2',
      }),
    );

    const image = pagesFrom(result)[0]?.imageinfo?.[0];
    if (!image?.url && !image?.thumburl) return null;

    const metadata = image.extmetadata ?? {};
    const author = cleanMetadata(metadata.Artist?.value);
    const license = cleanMetadata(metadata.LicenseShortName?.value);
    const licenseUrl = cleanMetadata(metadata.LicenseUrl?.value);
    const attribution = [author ? `Photo by ${author}` : null, license]
      .filter(Boolean)
      .join('; ');

    return {
      imageUrl: image.thumburl ?? image.url!,
      imageOriginalUrl: image.url ?? null,
      imageSource: 'Wikimedia Commons',
      imageAuthor: author,
      imageLicense: license,
      imageLicenseUrl: licenseUrl,
      imageSourcePageUrl: image.descriptionurl ?? null,
      imageAttribution: attribution || null,
    };
  }

  private async findCommonsPortrait(
    name: string,
    categoryName?: string | null,
  ): Promise<ImageMetadata | null> {
    const nameWords = normalise(name).split(' ').filter((word) => word.length > 1);
    // Commons filename matching is too weak for single-word names. Do not guess.
    if (nameWords.length < 2) return null;

    const result = await this.request(
      COMMONS_API,
      new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrsearch: `"${name}" ${categoryName ?? ''}`.trim(),
        gsrnamespace: '6',
        gsrlimit: '20',
        prop: 'imageinfo',
        iiprop: 'url|extmetadata',
        iiurlwidth: '600',
        format: 'json',
        formatversion: '2',
      }),
    );

    const candidates = pagesFrom(result)
      .filter((page) => page.title)
      .map((page) => {
        const fileName = normalise((page.title ?? '').replace(/^file\s+/, '').replace(/\.[a-z0-9]{2,5}$/i, ''));
        const matched = nameWords.filter((word) => fileName.includes(word)).length;
        return { page, coverage: matched / nameWords.length };
      })
      .filter((candidate) => candidate.coverage >= 0.75)
      .sort((a, b) => b.coverage - a.coverage);

    for (const candidate of candidates.slice(0, 3)) {
      if (!candidate.page.title) continue;
      const image = await this.getCommonsImage(candidate.page.title);
      if (image) return image;
    }
    return null;
  }

  async enrichPerson(input: {
    name: string;
    categoryName?: string | null;
  }): Promise<EnrichmentResult> {
    const name = input.name.trim();
    if (!name) return { found: false, bio: null, articleUrl: null, image: null };

    const page = await this.findBestArticle(name, input.categoryName);
    if (!page?.title) return { found: false, bio: null, articleUrl: null, image: null };

    let image: ImageMetadata | null = null;
    if (page.pageimage) {
      try {
        image = await this.getCommonsImage(`File:${page.pageimage.replace(/^File:/i, '')}`);
      } catch {
        // The matched article and biography remain useful if Commons is unavailable.
      }
    }

    if (!image && (page.thumbnail?.source || page.original?.source)) {
      image = {
        imageUrl: page.thumbnail?.source ?? page.original!.source!,
        imageOriginalUrl: page.original?.source ?? null,
        imageSource: 'Wikipedia',
        imageAuthor: null,
        imageLicense: null,
        imageLicenseUrl: null,
        imageSourcePageUrl: articleUrl(page.title),
        imageAttribution: null,
      };
    }

    if (!image) {
      try {
        image = await this.findCommonsPortrait(name, input.categoryName);
      } catch {
        // Missing portrait must not discard a verified article match.
      }
    }

    return {
      found: true,
      bio: page.extract ? truncate(page.extract.replace(/\s+/g, ' ').trim(), 1000) : null,
      articleUrl: articleUrl(page.title),
      image,
    };
  }
}
