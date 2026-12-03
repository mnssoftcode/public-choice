import { afterEach, describe, expect, it, vi } from 'vitest';

import { WikimediaService } from './wikimedia.service.js';

type MockPage = {
  pageid: number;
  title: string;
  extract?: string;
  pageimage?: string;
  thumbnail?: { source: string };
  original?: { source: string };
  pageprops?: { disambiguation?: string };
  categories?: Array<{ title: string }>;
};

function apiResponse(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  } as Response;
}

function installWikipediaMock(options: {
  searchTitles: string[];
  pages: MockPage[];
  commonsImage?: {
    url: string;
    thumburl?: string;
    descriptionurl?: string;
    extmetadata?: Record<string, { value?: string }>;
  };
}) {
  const fetchMock = vi.fn(async (input: string | URL | Request) => {
    const requestUrl =
      input instanceof Request
        ? input.url
        : input instanceof URL
          ? input.href
          : input;
    const url = new URL(requestUrl);
    const params = url.searchParams;

    if (url.hostname === 'en.wikipedia.org' && params.get('list') === 'search') {
      return apiResponse({
        query: { search: options.searchTitles.map((title) => ({ title })) },
      });
    }

    if (url.hostname === 'en.wikipedia.org' && params.has('prop')) {
      return apiResponse({ query: { pages: options.pages } });
    }

    if (url.hostname === 'commons.wikimedia.org' && params.has('prop')) {
      const image = options.commonsImage;
      return apiResponse({
        query: {
          pages: image
            ? [
                {
                  pageid: 900,
                  title: params.get('titles') ?? 'File:Portrait.jpg',
                  imageinfo: [image],
                },
              ]
            : [],
        },
      });
    }

    if (url.hostname === 'commons.wikimedia.org' && params.has('generator')) {
      return apiResponse({ query: { pages: [] } });
    }

    throw new Error(`Unexpected Wikimedia request: ${url.toString()}`);
  });

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('WikimediaService person discovery', () => {
  it.each([
    {
      name: 'Kapil Sharma',
      categoryName: 'Comedians',
      title: 'Kapil Sharma',
      extract: 'Kapil Sharma is an Indian comedian, actor and television presenter.',
    },
    {
      name: 'Shah Rukh Khan',
      categoryName: 'Actors',
      title: 'Shah Rukh Khan',
      extract: 'Shah Rukh Khan is an Indian actor and film producer.',
    },
    {
      name: 'Virat Kohli',
      categoryName: 'Cricketers',
      title: 'Virat Kohli',
      extract: 'Virat Kohli is an Indian international cricketer.',
    },
  ])('finds $name in the $categoryName category', async (person) => {
    installWikipediaMock({
      searchTitles: [person.title],
      pages: [{ pageid: 1, title: person.title, extract: person.extract }],
    });

    const result = await new WikimediaService().enrichPerson({
      name: person.name,
      categoryName: person.categoryName,
    });

    expect(result.found).toBe(true);
    expect(result.bio).toContain(person.name);
    expect(result.articleUrl).toBe(
      `https://en.wikipedia.org/wiki/${encodeURIComponent(person.title.replace(/ /g, '_'))}`,
    );
  });

  it('accepts a strong category-matched title variant', async () => {
    installWikipediaMock({
      searchTitles: ['Kapil Sharma (comedian)'],
      pages: [
        {
          pageid: 2,
          title: 'Kapil Sharma (comedian)',
          extract: 'Kapil Sharma is an Indian stand-up comedian and television host.',
        },
      ],
    });

    const result = await new WikimediaService().enrichPerson({
      name: 'Kapil Sharma',
      categoryName: 'Comedians',
    });

    expect(result.found).toBe(true);
    expect(result.articleUrl).toContain('Kapil_Sharma');
  });

  it('rejects an exact-name page without evidence for the requested category', async () => {
    installWikipediaMock({
      searchTitles: ['Kapil Sharma'],
      pages: [
        {
          pageid: 3,
          title: 'Kapil Sharma',
          extract: 'This page is about a village in India.',
        },
      ],
    });

    const result = await new WikimediaService().enrichPerson({
      name: 'Kapil Sharma',
      categoryName: 'Comedians',
    });

    expect(result).toEqual({ found: false, bio: null, articleUrl: null, image: null });
  });

  it('rejects disambiguation pages', async () => {
    installWikipediaMock({
      searchTitles: ['Rahul Sharma'],
      pages: [
        {
          pageid: 4,
          title: 'Rahul Sharma',
          extract: 'Rahul Sharma may refer to several people.',
          pageprops: { disambiguation: '' },
        },
      ],
    });

    const result = await new WikimediaService().enrichPerson({
      name: 'Rahul Sharma',
      categoryName: 'Actors',
    });

    expect(result.found).toBe(false);
  });

  it('rejects ambiguous non-exact candidates', async () => {
    installWikipediaMock({
      searchTitles: ['John Smith (actor)', 'John Smith (comedian)'],
      pages: [
        {
          pageid: 5,
          title: 'John Smith (actor)',
          extract: 'John Smith is an actor who appeared in television films.',
        },
        {
          pageid: 6,
          title: 'John Smith (comedian)',
          extract: 'John Smith is an actor and comedian on television.',
        },
      ],
    });

    const result = await new WikimediaService().enrichPerson({
      name: 'John Smith',
      categoryName: 'Actors',
    });

    expect(result.found).toBe(false);
  });

  it('returns a verified biography even when no portrait is available', async () => {
    installWikipediaMock({
      searchTitles: ['A Known Comedian'],
      pages: [
        {
          pageid: 7,
          title: 'A Known Comedian',
          extract: 'A Known Comedian is an Indian comedian.',
        },
      ],
    });

    const result = await new WikimediaService().enrichPerson({
      name: 'A Known Comedian',
      categoryName: 'Comedians',
    });

    expect(result.found).toBe(true);
    expect(result.bio).toContain('comedian');
    expect(result.image).toBeNull();
  });

  it('returns Commons image attribution and licence metadata', async () => {
    installWikipediaMock({
      searchTitles: ['Kapil Sharma'],
      pages: [
        {
          pageid: 8,
          title: 'Kapil Sharma',
          extract: 'Kapil Sharma is an Indian comedian.',
          pageimage: 'Kapil Sharma portrait.jpg',
        },
      ],
      commonsImage: {
        url: 'https://upload.wikimedia.org/original.jpg',
        thumburl: 'https://upload.wikimedia.org/thumb.jpg',
        descriptionurl: 'https://commons.wikimedia.org/wiki/File:Kapil_Sharma.jpg',
        extmetadata: {
          Artist: { value: 'Photographer Name' },
          LicenseShortName: { value: 'CC BY-SA 4.0' },
          LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0/' },
        },
      },
    });

    const result = await new WikimediaService().enrichPerson({
      name: 'Kapil Sharma',
      categoryName: 'Comedians',
    });

    expect(result.image).toEqual({
      imageUrl: 'https://upload.wikimedia.org/thumb.jpg',
      imageOriginalUrl: 'https://upload.wikimedia.org/original.jpg',
      imageSource: 'Wikimedia Commons',
      imageAuthor: 'Photographer Name',
      imageLicense: 'CC BY-SA 4.0',
      imageLicenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      imageSourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Kapil_Sharma.jpg',
      imageAttribution: 'Photo by Photographer Name; CC BY-SA 4.0',
    });
  });
});
