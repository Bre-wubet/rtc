/*
  Warnings:

  - You are about to drop the column `readAt` on the `Message` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "PresenceStatus" AS ENUM ('ONLINE', 'OFFLINE', 'AWAY', 'BUSY', 'IN_CALL', 'IDLE', 'DO_NOT_DISTURB');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "UserStatus" ADD VALUE 'IN_CALL';
ALTER TYPE "UserStatus" ADD VALUE 'IDLE';

-- AlterTable
ALTER TABLE "Message" DROP COLUMN "readAt";

-- AlterTable
ALTER TABLE "Presence" ADD COLUMN     "device" TEXT,
ADD COLUMN     "location" TEXT,
ADD COLUMN     "status" "PresenceStatus" NOT NULL DEFAULT 'OFFLINE',
ADD COLUMN     "statusMessage" TEXT;

-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "avatar" TEXT,
ADD COLUMN     "description" TEXT;

-- CreateTable
CREATE TABLE "MessageRead" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageRead_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MessageRead_messageId_userId_key" ON "MessageRead"("messageId", "userId");

-- AddForeignKey
ALTER TABLE "MessageRead" ADD CONSTRAINT "MessageRead_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageRead" ADD CONSTRAINT "MessageRead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
