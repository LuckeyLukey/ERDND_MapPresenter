import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PresentationViewer } from './PresentationViewer';

const presentation = {
  id: 'tafelrunde',
  title: 'Tafelrunde',
  region: 'limgrave',
  slides: ['/001.webp', '/002.webp'],
};

describe('PresentationViewer', () => {
  it('behält ein geladenes Bild bei einer neuen Callback-Referenz sichtbar', () => {
    const { rerender } = render(
      <PresentationViewer presentation={presentation} initialSlide={0} onSlide={vi.fn()} onClose={vi.fn()} />,
    );
    const image = screen.getByRole('img', { name: 'Tafelrunde, Bild 1' });
    fireEvent.load(image);
    expect(image).toHaveClass('loaded');

    rerender(
      <PresentationViewer presentation={presentation} initialSlide={0} onSlide={vi.fn()} onClose={vi.fn()} />,
    );

    expect(screen.getByRole('img', { name: 'Tafelrunde, Bild 1' })).toHaveClass('loaded');
    expect(screen.queryByText('Bild wird geladen …')).not.toBeInTheDocument();
  });
});
