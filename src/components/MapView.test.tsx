import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MapView } from './MapView';

const locations = [
  { id: 'a', name: 'Fort', region: 'r', x: 1, y: 2, presentationId: 'a', visible: true },
  { id: 'b', name: 'Geheimgang', region: 'r', x: 3, y: 4, presentationId: 'b', visible: false },
];

describe('MapView', () => {
  it('zeigt versteckte Orte nur im Editor', () => {
    const props = { locations, onOpen: vi.fn(), mapSource: '/map.webp', mapName: 'Karte' };
    const { rerender } = render(<MapView {...props} />);
    expect(screen.getByRole('button', { name: 'Fort' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Geheimgang/ })).not.toBeInTheDocument();
    rerender(<MapView {...props} editorMode />);
    expect(screen.getByRole('button', { name: 'Geheimgang (versteckt)' })).toBeInTheDocument();
  });
});
