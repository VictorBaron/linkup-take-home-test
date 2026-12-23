import { Controller, Get } from '@nestjs/common';
import type { IndexStatusDto, SourceDto } from '@repo/contracts';
import { GetIndexStatus } from '../../application/get-index-status.use-case';
import { ListSources } from '../../application/list-sources.use-case';
import { toIndexStatusDto } from './news.presenter';

@Controller()
export class NewsController {
  constructor(
    private readonly getIndexStatus: GetIndexStatus,
    private readonly listSources: ListSources,
  ) {}

  @Get('index-status')
  async indexStatus(): Promise<IndexStatusDto> {
    return toIndexStatusDto(await this.getIndexStatus.execute());
  }

  @Get('sources')
  sources(): SourceDto[] {
    return this.listSources.execute();
  }
}
