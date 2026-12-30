import { Injectable } from '@nestjs/common';
import { type Language, type Source, SourceCatalogue } from '../domain/source-catalogue';

@Injectable()
export class ListSources {
  constructor(private readonly catalogue: SourceCatalogue) {}

  execute(language: Language): Source[] {
    return this.catalogue.listSources(language);
  }
}
