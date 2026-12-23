import type { Article as ArticleRow } from '../../../generated/prisma/client';
import { Article } from '../../domain/article';

export const toArticle = (row: ArticleRow): Article =>
  Article.fromSnapshot({ ...row, language: row.language === 'fr' ? 'fr' : 'en' });
