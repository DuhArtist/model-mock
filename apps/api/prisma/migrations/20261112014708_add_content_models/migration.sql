-- CreateEnum
CREATE TYPE "ReleaseType" AS ENUM ('SINGLE', 'EP', 'ALBUM', 'MIXTAPE', 'FEATURE', 'APPEARANCE');

-- CreateTable
CREATE TABLE "collections" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "coverImage" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "artworks" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT NOT NULL,
    "dimensions" TEXT,
    "medium" TEXT,
    "year" INTEGER,
    "available" BOOLEAN NOT NULL DEFAULT false,
    "price" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "collectionId" TEXT,
    "soundsLikeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "artworks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "music_releases" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "coverImage" TEXT NOT NULL,
    "releaseDate" TIMESTAMP(3) NOT NULL,
    "type" "ReleaseType" NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "spotifyUrl" TEXT,
    "appleMusicUrl" TEXT,
    "bandcampUrl" TEXT,
    "youtubeUrl" TEXT,
    "soundcloudUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "music_releases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tracks" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "trackNumber" INTEGER NOT NULL,
    "durationSec" INTEGER NOT NULL,
    "audioUrl" TEXT,
    "lyrics" TEXT,
    "credits" TEXT,
    "releaseId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tracks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "collections_slug_key" ON "collections"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "artworks_slug_key" ON "artworks"("slug");

-- CreateIndex
CREATE INDEX "artworks_collectionId_idx" ON "artworks"("collectionId");

-- CreateIndex
CREATE INDEX "artworks_soundsLikeId_idx" ON "artworks"("soundsLikeId");

-- CreateIndex
CREATE UNIQUE INDEX "music_releases_slug_key" ON "music_releases"("slug");

-- CreateIndex
CREATE INDEX "music_releases_releaseDate_idx" ON "music_releases"("releaseDate");

-- CreateIndex
CREATE INDEX "tracks_releaseId_idx" ON "tracks"("releaseId");

-- CreateIndex
CREATE UNIQUE INDEX "tracks_releaseId_trackNumber_key" ON "tracks"("releaseId", "trackNumber");

-- AddForeignKey
ALTER TABLE "artworks" ADD CONSTRAINT "artworks_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "collections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artworks" ADD CONSTRAINT "artworks_soundsLikeId_fkey" FOREIGN KEY ("soundsLikeId") REFERENCES "music_releases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tracks" ADD CONSTRAINT "tracks_releaseId_fkey" FOREIGN KEY ("releaseId") REFERENCES "music_releases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
