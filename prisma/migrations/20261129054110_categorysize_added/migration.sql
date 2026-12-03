/*
  Warnings:

  - You are about to drop the column `sizeTypeId` on the `sizes` table. All the data in the column will be lost.
  - You are about to drop the `size_types` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[name]` on the table `sizes` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "sizes" DROP CONSTRAINT "sizes_sizeTypeId_fkey";

-- DropForeignKey
ALTER TABLE "subcategories" DROP CONSTRAINT "subcategories_categoryId_fkey";

-- DropIndex
DROP INDEX "sizes_sizeTypeId_name_key";

-- DropIndex
DROP INDEX "sizes_sizeTypeId_sortOrder_idx";

-- DropIndex
DROP INDEX "subcategories_categoryId_idx";

-- AlterTable
ALTER TABLE "sizes" DROP COLUMN "sizeTypeId";

-- AlterTable
ALTER TABLE "subcategories" ADD COLUMN     "sortOrder" INTEGER;

-- DropTable
DROP TABLE "size_types";

-- CreateTable
CREATE TABLE "subcategory_sizes" (
    "subcategoryId" TEXT NOT NULL,
    "sizeId" TEXT NOT NULL,

    CONSTRAINT "subcategory_sizes_pkey" PRIMARY KEY ("subcategoryId","sizeId")
);

-- CreateIndex
CREATE UNIQUE INDEX "sizes_name_key" ON "sizes"("name");

-- CreateIndex
CREATE INDEX "sizes_sortOrder_idx" ON "sizes"("sortOrder");

-- CreateIndex
CREATE INDEX "subcategories_categoryId_sortOrder_name_idx" ON "subcategories"("categoryId", "sortOrder", "name");

-- AddForeignKey
ALTER TABLE "subcategories" ADD CONSTRAINT "subcategories_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subcategory_sizes" ADD CONSTRAINT "subcategory_sizes_subcategoryId_fkey" FOREIGN KEY ("subcategoryId") REFERENCES "subcategories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subcategory_sizes" ADD CONSTRAINT "subcategory_sizes_sizeId_fkey" FOREIGN KEY ("sizeId") REFERENCES "sizes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
