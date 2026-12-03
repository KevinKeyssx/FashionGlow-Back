/*
  Warnings:

  - You are about to drop the column `colorFamily` on the `product_variants` table. All the data in the column will be lost.
  - You are about to drop the column `colorHex` on the `product_variants` table. All the data in the column will be lost.
  - You are about to drop the column `colorName` on the `product_variants` table. All the data in the column will be lost.
  - You are about to drop the column `size` on the `product_variants` table. All the data in the column will be lost.
  - You are about to drop the column `sizeOrder` on the `product_variants` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[productId,colorId,sizeId]` on the table `product_variants` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `colorId` to the `product_variants` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sizeId` to the `product_variants` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ColorFamily" AS ENUM ('BLACK', 'WHITE', 'GRAY', 'BEIGE', 'BROWN', 'BLUE', 'GREEN', 'RED', 'PINK', 'PURPLE', 'YELLOW', 'ORANGE', 'GOLD', 'SILVER', 'MULTICOLOR', 'TRANSPARENT');

-- DropIndex
DROP INDEX "product_variants_colorFamily_idx";

-- DropIndex
DROP INDEX "product_variants_productId_stock_idx";

-- DropIndex
DROP INDEX "product_variants_size_idx";

-- AlterTable
ALTER TABLE "product_variants" DROP COLUMN "colorFamily",
DROP COLUMN "colorHex",
DROP COLUMN "colorName",
DROP COLUMN "size",
DROP COLUMN "sizeOrder",
ADD COLUMN     "colorId" TEXT NOT NULL,
ADD COLUMN     "sizeId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "colors" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "colorFamily" "ColorFamily" NOT NULL,
    "hex" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "colors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "size_types" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "size_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sizes" (
    "id" TEXT NOT NULL,
    "sizeTypeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sizes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "colors_name_key" ON "colors"("name");

-- CreateIndex
CREATE UNIQUE INDEX "size_types_name_key" ON "size_types"("name");

-- CreateIndex
CREATE UNIQUE INDEX "size_types_slug_key" ON "size_types"("slug");

-- CreateIndex
CREATE INDEX "sizes_sizeTypeId_sortOrder_idx" ON "sizes"("sizeTypeId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "sizes_sizeTypeId_name_key" ON "sizes"("sizeTypeId", "name");

-- CreateIndex
CREATE INDEX "product_variants_colorId_idx" ON "product_variants"("colorId");

-- CreateIndex
CREATE INDEX "product_variants_sizeId_idx" ON "product_variants"("sizeId");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_productId_colorId_sizeId_key" ON "product_variants"("productId", "colorId", "sizeId");

-- AddForeignKey
ALTER TABLE "sizes" ADD CONSTRAINT "sizes_sizeTypeId_fkey" FOREIGN KEY ("sizeTypeId") REFERENCES "size_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_colorId_fkey" FOREIGN KEY ("colorId") REFERENCES "colors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_sizeId_fkey" FOREIGN KEY ("sizeId") REFERENCES "sizes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
