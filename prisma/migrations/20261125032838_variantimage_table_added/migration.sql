/*
  Warnings:

  - You are about to drop the column `colorFamily` on the `product_images` table. All the data in the column will be lost.
  - You are about to drop the column `position` on the `product_images` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "product_images" DROP CONSTRAINT "product_images_productId_fkey";

-- DropIndex
DROP INDEX "product_images_productId_position_idx";

-- AlterTable
ALTER TABLE "product_images" DROP COLUMN "colorFamily",
DROP COLUMN "position",
ALTER COLUMN "productId" DROP NOT NULL,
ALTER COLUMN "altText" DROP NOT NULL;

-- CreateTable
CREATE TABLE "variant_images" (
    "variantId" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "variant_images_pkey" PRIMARY KEY ("variantId","imageId")
);

-- CreateIndex
CREATE INDEX "variant_images_variantId_position_idx" ON "variant_images"("variantId", "position");

-- CreateIndex
CREATE INDEX "product_images_productId_idx" ON "product_images"("productId");

-- AddForeignKey
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "variant_images" ADD CONSTRAINT "variant_images_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "product_variants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "variant_images" ADD CONSTRAINT "variant_images_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "product_images"("id") ON DELETE CASCADE ON UPDATE CASCADE;
