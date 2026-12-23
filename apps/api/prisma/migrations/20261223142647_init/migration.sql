-- Full-text search that ignores accents, in English and in French
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE TEXT SEARCH CONFIGURATION news_en (COPY = english);
ALTER TEXT SEARCH CONFIGURATION news_en ALTER MAPPING FOR hword, hword_part, word WITH unaccent, english_stem;
CREATE TEXT SEARCH CONFIGURATION news_fr (COPY = french);
ALTER TEXT SEARCH CONFIGURATION news_fr ALTER MAPPING FOR hword, hword_part, word WITH unaccent, french_stem;

-- CreateTable
CREATE TABLE "articles" (
    "id" UUID NOT NULL,
    "url" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "image_url" TEXT,
    "language" TEXT NOT NULL,
    "source_id" TEXT NOT NULL,
    "published_at" TIMESTAMPTZ(3) NOT NULL,
    "collected_at" TIMESTAMPTZ(3) NOT NULL,
    "search_vector" tsvector GENERATED ALWAYS AS (
      CASE "language"
        WHEN 'fr' THEN setweight(to_tsvector('news_fr'::regconfig, "title"), 'A') || setweight(to_tsvector('news_fr'::regconfig, "excerpt"), 'B')
        ELSE setweight(to_tsvector('news_en'::regconfig, "title"), 'A') || setweight(to_tsvector('news_en'::regconfig, "excerpt"), 'B')
      END
    ) STORED,

    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "top_stories" (
    "rank" INTEGER NOT NULL,
    "article_id" UUID NOT NULL,
    "source_count" INTEGER NOT NULL,

    CONSTRAINT "top_stories_pkey" PRIMARY KEY ("rank")
);

-- CreateTable
CREATE TABLE "collection_runs" (
    "id" UUID NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL,
    "finished_at" TIMESTAMPTZ(3) NOT NULL,
    "failed_feed_count" INTEGER NOT NULL,

    CONSTRAINT "collection_runs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "articles_url_key" ON "articles"("url");

-- CreateIndex
CREATE INDEX "articles_published_at_idx" ON "articles"("published_at");

-- CreateIndex
CREATE INDEX "articles_search_vector_idx" ON "articles" USING GIN ("search_vector");

-- CreateIndex
CREATE UNIQUE INDEX "top_stories_article_id_key" ON "top_stories"("article_id");

-- CreateIndex
CREATE INDEX "collection_runs_finished_at_idx" ON "collection_runs"("finished_at");

-- AddForeignKey
ALTER TABLE "top_stories" ADD CONSTRAINT "top_stories_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
