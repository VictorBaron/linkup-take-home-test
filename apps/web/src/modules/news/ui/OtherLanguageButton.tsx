import type { Language } from '@repo/contracts';
import { Button } from '@/shared/ui/Button';
import { otherLanguage } from '../model/language';

interface OtherLanguageButtonProps {
  language: Language;
  onChange: (language: Language) => void;
}

export function OtherLanguageButton({ language, onChange }: OtherLanguageButtonProps) {
  const { value, name } = otherLanguage(language);
  return (
    <Button variant="secondary" onClick={() => onChange(value)}>
      Search in {name}
    </Button>
  );
}
