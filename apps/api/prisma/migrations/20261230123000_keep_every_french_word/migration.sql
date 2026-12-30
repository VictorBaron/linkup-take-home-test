-- PostgreSQL ignores French words that are also nouns, such as "avions" (planes).
-- The index now keeps every French word: the API removes the common ones from the query.
CREATE TEXT SEARCH DICTIONARY news_fr_stem (TEMPLATE = snowball, LANGUAGE = french);
ALTER TEXT SEARCH CONFIGURATION news_fr ALTER MAPPING FOR asciihword, asciiword, hword_asciipart WITH news_fr_stem;
ALTER TEXT SEARCH CONFIGURATION news_fr ALTER MAPPING FOR hword, hword_part, word WITH unaccent, news_fr_stem;

-- Changing a configuration does not update the generated column. Writing the row does.
UPDATE "articles" SET "title" = "title" WHERE "language" = 'fr';
