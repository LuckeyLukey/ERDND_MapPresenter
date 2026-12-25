import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PresentationList } from './PresentationList';

const presentations = [
  { id: 'hainhoehle', title: 'Hainhöhle', region: 'limgrave', slides: ['/1.webp'] },
  { id: 'fort-haight', title: 'Fort Haight', region: 'limgrave', slides: ['/1.webp', '/2.webp'] },
  { id: 'tafelrunde', title: 'Tafelrunde', region: 'limgrave', slides: ['/1.webp'] },
  { id: 'intro', title: 'Intro', region: 'limgrave', slides: ['/1.webp'] },
];

describe('PresentationList', () => {
  it('zeigt POIs, aber weder Intro noch Tafelrunde', () => {
    render(<PresentationList presentations={presentations} onOpen={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Hainhöhle/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Tafelrunde/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Intro/ })).not.toBeInTheDocument();
  });

  it('filtert und öffnet den ausgewählten POI', () => {
    const onOpen = vi.fn();
    render(<PresentationList presentations={presentations} onOpen={onOpen} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'fort' } });
    fireEvent.click(screen.getByRole('button', { name: /Fort Haight/ }));
    expect(onOpen).toHaveBeenCalledWith('fort-haight');
    expect(screen.queryByRole('button', { name: /Hainhöhle/ })).not.toBeInTheDocument();
  });

  it('bietet das Verstecken und Zeigen nur für Orte mit Marker an', () => {
    const onToggle = vi.fn();
    const onOpen = vi.fn();
    const camp = { id: 'camp', title: 'Lager', region: 'limgrave', slides: ['/1.webp'] };
    render(<PresentationList presentations={[...presentations, camp]} onOpen={onOpen} visibility={new Map([['hainhoehle', true], ['fort-haight', false]])} onToggleVisibility={onToggle} />);
    fireEvent.click(screen.getByRole('button', { name: 'Hainhöhle auf der Karte verstecken' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fort Haight auf der Karte zeigen' }));
    expect(onToggle.mock.calls).toEqual([['hainhoehle', false], ['fort-haight', true]]);
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /Lager auf der Karte/ })).not.toBeInTheDocument();
  });
});
