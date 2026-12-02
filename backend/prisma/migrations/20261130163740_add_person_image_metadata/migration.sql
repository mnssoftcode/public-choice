-- AlterTable
ALTER TABLE "people" ADD COLUMN     "image_attribution" VARCHAR(500),
ADD COLUMN     "image_author" VARCHAR(255),
ADD COLUMN     "image_license" VARCHAR(100),
ADD COLUMN     "image_source" VARCHAR(100),
ADD COLUMN     "image_source_page_url" VARCHAR(2048);
