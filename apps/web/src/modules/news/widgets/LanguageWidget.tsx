import type { Language } from '@repo/contracts';
import { useNavigate } from 'react-router';
import { type Choice, ChoiceGroup } from '../ui/ChoiceGroup';

const LANGUAGES: Choice<Language>[] = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'Français' },
];

interface LanguageWidgetProps {
  language: Language;
  toPath: (language: Language) => string;
}

export function LanguageWidget({ language, toPath }: LanguageWidgetProps) {
  const navigate = useNavigate();
  return (
    <ChoiceGroup
      layout="inline"
      legend="News in"
      choices={LANGUAGES}
      value={language}
      onChange={(chosen) => navigate(toPath(chosen), { replace: true, preventScrollReset: true })}
    />
  );
}
