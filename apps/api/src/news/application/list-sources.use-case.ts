import { Injectable } from '@nestjs/common';
import { type Source, SourceCatalogue } from '../domain/source-catalogue';

@Injectable()
export class ListSources {
  constructor(private readonly catalogue: SourceCatalogue) {}

  execute(): Source[] {
    return this.catalogue.listSources();
  }
}
