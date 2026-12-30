import type { Language } from '@repo/contracts';
import { Button } from '@/shared/ui/Button';
import { OtherLanguageButton } from './OtherLanguageButton';

interface NothingFoundProps {
  query: string;
  language: Language;
  isFiltered: boolean;
  onClearFilters: () => void;
  onLanguageChange: (language: Language) => void;
}

export function NothingFound({ query, language, isFiltered, onClearFilters, onLanguageChange }: NothingFoundProps) {
  return (
    <div className="border border-line bg-surface p-6 sm:p-10">
      <h2 className="wrap-anywhere mb-3 font-serif text-3xl">Nothing found for “{query}”</h2>
      <p className="text-muted">
        {isFiltered ? 'Try fewer words or clear the filters.' : 'Try fewer words, or another spelling.'}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        {isFiltered && (
          <Button variant="secondary" onClick={onClearFilters}>
            Clear filters
          </Button>
        )}
        <OtherLanguageButton language={language} onChange={onLanguageChange} />
      </div>
    </div>
  );
}
