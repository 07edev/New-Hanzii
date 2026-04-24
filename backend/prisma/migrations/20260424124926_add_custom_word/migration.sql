-- CreateTable
CREATE TABLE "CustomWord" (
    "id" TEXT NOT NULL,
    "deckId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "hanzi" TEXT NOT NULL,
    "pinyin" TEXT NOT NULL,
    "vietnamese" TEXT NOT NULL,
    "note" TEXT,
    "example" TEXT,
    "exampleMeaning" TEXT,
    "imageUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'new',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomWord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CustomWord_deckId_idx" ON "CustomWord"("deckId");

-- CreateIndex
CREATE INDEX "CustomWord_userId_idx" ON "CustomWord"("userId");

-- AddForeignKey
ALTER TABLE "CustomWord" ADD CONSTRAINT "CustomWord_deckId_fkey" FOREIGN KEY ("deckId") REFERENCES "Deck"("id") ON DELETE CASCADE ON UPDATE CASCADE;
