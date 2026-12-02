
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const people = [
  { name: "Taylor Swift", slug: "taylor-swift", categories: ["singers"] },
  { name: "Arijit Singh", slug: "arijit-singh", categories: ["singers"] },
  {
    name: "Sidhu Moose Wala",
    slug: "sidhu-moose-wala",
    categories: ["singers"],
  },
  {
    name: "Cheema Y",
    slug: "cheema-y",
    categories: ["singers"],
  },
  {
    name: "Dhanda Nyoliwala",
    slug: "dhanda-nyoliwala",
    categories: ["singers"],
  },

  { name: "Shah Rukh Khan", slug: "shah-rukh-khan", categories: ["actors"] },
  { name: "Leonardo DiCaprio", slug: "leonardo-dicaprio", categories: ["actors"] },

  { name: "Virat Kohli", slug: "virat-kohli", categories: ["cricketers", "athletes"] },
  { name: "MS Dhoni", slug: "ms-dhoni", categories: ["cricketers"] },

  { name: "Lionel Messi", slug: "lionel-messi", categories: ["footballers", "athletes"] },
  { name: "Cristiano Ronaldo", slug: "cristiano-ronaldo", categories: ["footballers", "athletes"] },

  { name: "Neeraj Chopra", slug: "neeraj-chopra", categories: ["athletes"] },
  { name: "Usain Bolt", slug: "usain-bolt", categories: ["athletes"] },

  { name: "Elon Musk", slug: "elon-musk", categories: ["entrepreneurs"] },
  { name: "Bill Gates", slug: "bill-gates", categories: ["entrepreneurs"] },

  { name: "Narendra Modi", slug: "narendra-modi", categories: ["politicians"] },
  { name: "Donald Trump", slug: "donald-trump", categories: ["politicians"] },

  { name: "MrBeast", slug: "mrbeast", categories: ["content-creators"] },
  { name: "PewDiePie", slug: "pewdiepie", categories: ["content-creators"] },

  { name: "Kevin Hart", slug: "kevin-hart", categories: ["comedians"] },
  { name: "Kapil Sharma", slug: "kapil-sharma", categories: ["comedians"] },
];

async function main() {
  for (const item of people) {
    const person = await prisma.person.upsert({
      where: { slug: item.slug },
      update: { name: item.name },
      create: {
        name: item.name,
        slug: item.slug,
      },
    });

    for (const categorySlug of item.categories) {
      const category = await prisma.category.findUnique({
        where: { slug: categorySlug },
        select: { id: true },
      });

      if (!category) {
        throw new Error(`Category not found: ${categorySlug}`);
      }

      await prisma.categoryPerson.upsert({
        where: {
          categoryId_personId: {
            categoryId: category.id,
            personId: person.id,
          },
        },
        update: {},
        create: {
          categoryId: category.id,
          personId: person.id,
        },
      });
    }
  }

  console.log(`Successfully seeded ${people.length} personalities.`);
}

main()
  .catch((error: unknown) => {
    console.error("People seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
