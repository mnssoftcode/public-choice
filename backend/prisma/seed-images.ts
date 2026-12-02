
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is missing from .env");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const USER_AGENT = "PublicChoice/1.0 (development)";

async function fetchCommonsImage(fileTitle: string) {
  const params = new URLSearchParams({
    action: "query",
    titles: fileTitle,
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "600",
    format: "json",
  });

  const response = await fetch(
    `https://commons.wikimedia.org/w/api.php?${params}`,
    {
      headers: {
        "User-Agent": USER_AGENT,
      },
    },
  );

  if (!response.ok) {
    throw new Error(`Wikimedia API error: ${response.status}`);
  }

  const result = await response.json();

  const page = Object.values(
    result.query?.pages ?? {},
  )[0] as {
    title?: string;
    imageinfo?: Array<{
      thumburl?: string;
      url?: string;
      descriptionurl?: string;
      extmetadata?: Record<string, { value?: string }>;
    }>;
  } | undefined;

  const image = page?.imageinfo?.[0];

  if (!image) {
    throw new Error(`No image found for ${fileTitle}`);
  }

  const metadata = image.extmetadata ?? {};

  const clean = (value?: string) =>
    (value ?? "")
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();

  const author = clean(metadata.Artist?.value);
  const license = clean(metadata.LicenseShortName?.value);
  const licenseUrl = clean(metadata.LicenseUrl?.value);

  if (!author || !license || !image.descriptionurl) {
    throw new Error(`Required attribution metadata missing for ${fileTitle}`);
  }

  return {
    imageUrl: image.thumburl ?? image.url,
    imageSource: "Wikimedia Commons",
    imageAuthor: author,
    imageLicense: license,
    imageSourcePageUrl: image.descriptionurl,
    imageAttribution: `Photo by ${author}; ${license} (${licenseUrl}).`,
  };
}


async function main() {
  const assets = [
    {
      personSlug: "arijit-singh",
      fileTitle: "File:Arijit Singh.jpg",
    },
    {
      personSlug: "dhanda-nyoliwala",
      fileTitle: "File:Dhanda Nyoliwala Picture.jpg",
    },
  ];

  for (const asset of assets) {
    console.log(`Fetching image for ${asset.personSlug}...`);

    const person = await prisma.person.findUnique({
      where: { slug: asset.personSlug },
      select: { id: true, name: true },
    });

    if (!person) {
      console.warn(`Person not found: ${asset.personSlug}. Skipping.`);
      continue;
    }

    const imageData = await fetchCommonsImage(asset.fileTitle);

    if (!imageData.imageUrl) {
      console.warn(`No image URL found for ${person.name}. Skipping.`);
      continue;
    }

    const updatedPerson = await prisma.person.update({
      where: { id: person.id },
      data: imageData,
      select: {
        name: true,
        imageUrl: true,
        imageSource: true,
        imageAuthor: true,
        imageLicense: true,
        imageSourcePageUrl: true,
        imageAttribution: true,
      },
    });

    console.log("Successfully updated:");
    console.log(JSON.stringify(updatedPerson, null, 2));
  }
}

main()
  .catch((error) => {
    console.error("Image seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
