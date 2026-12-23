import type { TextSegmentDto } from '@repo/contracts';
import { Fragment } from 'react';

export function HighlightedText({ segments }: { segments: TextSegmentDto[] }) {
  return segments.map(({ text, isMatch }, index) => {
    const key = `${index}-${text}`;
    return isMatch ? <mark key={key}>{text}</mark> : <Fragment key={key}>{text}</Fragment>;
  });
}
