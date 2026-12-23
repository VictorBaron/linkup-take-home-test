import type { Language, SearchPeriod, SourceDto } from '@repo/contracts';
import type { SearchParams } from '../model/search-params';
import { type FilterOption, FilterSelect } from './FilterSelect';
import { SortChoice } from './SortChoice';

const LANGUAGES: FilterOption<Language>[] = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'Français' },
];

const PERIODS: FilterOption<SearchPeriod>[] = [
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
];

interface OutletChoice {
  sources: SourceDto[];
  selectedId: string | undefined;
}

// An active filter always has its option, even when the outlets are missing: it must stay visible and removable.
const toOutletOptions = ({ sources, selectedId }: OutletChoice): FilterOption<string>[] => {
  const options = sources.map(({ id, name }) => ({ value: id, label: name }));
  if (!selectedId || sources.some(({ id }) => id === selectedId)) return options;
  return [...options, { value: selectedId, label: selectedId }];
};

interface SearchToolbarProps {
  params: SearchParams;
  sources: SourceDto[];
  onChange: (params: SearchParams) => void;
}

export function SearchToolbar({ params, sources, onChange }: SearchToolbarProps) {
  const outlets = toOutletOptions({ sources, selectedId: params.source });
  return (
    <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end">
      <div className="col-span-2 sm:mr-auto">
        <SortChoice value={params.sort} onChange={(sort) => onChange({ ...params, sort })} />
      </div>
      <FilterSelect
        label="Language"
        allLabel="All languages"
        options={LANGUAGES}
        value={params.language}
        onChange={(language) => onChange({ ...params, language })}
      />
      <FilterSelect
        label="Period"
        allLabel="Any time"
        options={PERIODS}
        value={params.since}
        onChange={(since) => onChange({ ...params, since })}
      />
      <div className="col-span-2">
        <FilterSelect
          label="Outlet"
          allLabel="All outlets"
          options={outlets}
          value={params.source}
          isDisabled={outlets.length === 0}
          onChange={(source) => onChange({ ...params, source })}
        />
      </div>
    </div>
  );
}
