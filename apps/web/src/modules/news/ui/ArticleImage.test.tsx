import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ArticleImage } from './ArticleImage';

const BROKEN = 'https://img.test/broken.jpg';
const VALID = 'https://img.test/valid.jpg';

const image = () => screen.queryByRole('presentation');

describe('ArticleImage', () => {
  it('should hide an image that cannot be loaded', () => {
    render(<ArticleImage url={BROKEN} />);

    fireEvent.error(screen.getByRole('presentation'));

    expect(image()).not.toBeInTheDocument();
  });

  it('should show the image of the next article after a broken one', () => {
    const { rerender } = render(<ArticleImage url={BROKEN} />);
    fireEvent.error(screen.getByRole('presentation'));

    rerender(<ArticleImage url={VALID} />);

    expect(image()).toHaveAttribute('src', VALID);
  });
});
