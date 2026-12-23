import { Controller, Get, Query } from '@nestjs/common';
import {
  type IndexStatusDto,
  type SearchNewsQuery,
  type SearchNewsResponse,
  type SourceDto,
  searchNewsQuerySchema,
} from '@repo/contracts';
import { GetIndexStatus } from '../../application/get-index-status.use-case';
import { ListSources } from '../../application/list-sources.use-case';
import { SearchNews } from '../../application/search-news.use-case';
import { NewsPresenter } from './news.presenter';
import { decodeCursor } from './search-cursor';

@Controller()
export class NewsController {
  constructor(
    private readonly searchNews: SearchNews,
    private readonly getIndexStatus: GetIndexStatus,
    private readonly listSources: ListSources,
    private readonly presenter: NewsPresenter,
  ) {}

  @Get('search')
  async search(@Query({ schema: searchNewsQuerySchema }) query: SearchNewsQuery): Promise<SearchNewsResponse> {
    const { q, source, cursor, ...criteria } = query;
    const page = await this.searchNews.execute({
      ...criteria,
      query: q,
      sourceId: source,
      position: cursor === undefined ? undefined : decodeCursor(cursor),
    });
    return this.presenter.toSearchNewsResponse(page);
  }

  @Get('index-status')
  async indexStatus(): Promise<IndexStatusDto> {
    return this.presenter.toIndexStatusDto(await this.getIndexStatus.execute());
  }

  @Get('sources')
  sources(): SourceDto[] {
    return this.listSources.execute();
  }
}
