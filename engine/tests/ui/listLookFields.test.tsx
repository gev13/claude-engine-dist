// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PointsLookFields, ProseListFields } from '@/components/admin/ListLookFields';

/* 3.44 — the fields for list items drawn as tiles or ruled rows: they show
   what is stored, write each key, and remove it (and an emptied object) once
   cleared, so an untouched block stays untouched. */

afterEach(cleanup);

/** The select under a field's label (Field's label is not tied to its control). */
const select = (label: string) => screen.getAllByText(label).map((el) => el.closest('div')?.querySelector('select')).find(Boolean) as HTMLSelectElement;

const tile = { background: 'rgba(0,0,0,0.06)', padding: '8px 14px', corners: { style: 'leaf', size: 12, corners: ['tr', 'bl'] } };

describe('a card’s bullet points as tiles', () => {
  it('shows the tile fields only once tiles are chosen, and writes the look', () => {
    const set = vi.fn();
    render(<PointsLookFields props={{ variant: 'overlay' }} set={set} />);
    expect(screen.queryByDisplayValue('8px 14px')).toBeNull();
    fireEvent.change(select('Each bullet point'), { target: { value: 'tiles' } });
    expect(set).toHaveBeenLastCalledWith({ variant: 'overlay', pointsLook: 'tiles' });
  });

  it('shows the stored tile, and drops the tile once its last value is emptied', () => {
    const set = vi.fn();
    render(<PointsLookFields props={{ pointsLook: 'tiles', pointsTile: { padding: '8px 14px' } }} set={set} />);
    const padding = screen.getByDisplayValue('8px 14px');
    fireEvent.change(padding, { target: { value: '' } });
    expect(set).toHaveBeenLastCalledWith({ pointsLook: 'tiles' });
  });

  it('back to bullets removes the look', () => {
    const set = vi.fn();
    render(<PointsLookFields props={{ pointsLook: 'tiles', pointsTile: tile }} set={set} />);
    expect(screen.getByDisplayValue('rgba(0,0,0,0.06)')).toBeTruthy();
    fireEvent.change(select('Each bullet point'), { target: { value: '' } });
    expect(set).toHaveBeenLastCalledWith({ pointsTile: tile });
  });
});

describe('a Text block’s bullet list', () => {
  it('offers the tile fields with tiles, the rule fields with rows, each per the look in use', () => {
    render(<ProseListFields props={{ listLook: 'tiles', listLookMobile: 'rules', listTile: { ...tile, gap: '4px' }, listRule: { padding: '14px 0', color: 'rgba(0,0,0,0.3)' } }} set={vi.fn()} />);
    expect(screen.getByDisplayValue('4px')).toBeTruthy();
    expect(screen.getByDisplayValue('14px 0')).toBeTruthy();
    expect(screen.getByDisplayValue('rgba(0,0,0,0.3)')).toBeTruthy();
    cleanup();
    render(<ProseListFields props={{ listLook: 'tiles', listLookMobile: 'plain', listRule: { padding: '14px 0' } }} set={vi.fn()} />);
    expect(screen.queryByDisplayValue('14px 0')).toBeNull();
  });

  it('writes the looks, a phone look of its own, and clears them', () => {
    const set = vi.fn();
    render(<ProseListFields props={{ html: '<ul><li>a</li></ul>' }} set={set} />);
    fireEvent.change(select('Bullet list drawn as'), { target: { value: 'tiles' } });
    expect(set).toHaveBeenLastCalledWith({ html: '<ul><li>a</li></ul>', listLook: 'tiles' });
    fireEvent.change(select('— on phones'), { target: { value: 'plain' } });
    expect(set).toHaveBeenLastCalledWith({ html: '<ul><li>a</li></ul>', listLookMobile: 'plain' });
    cleanup();
    set.mockReset();
    render(<ProseListFields props={{ listLook: 'rules', listRule: { width: '1px' } }} set={set} />);
    fireEvent.change(screen.getByDisplayValue('1px'), { target: { value: '' } });
    expect(set).toHaveBeenLastCalledWith({ listLook: 'rules' });
  });

  it('writes the items’ type and the space above the list', () => {
    const set = vi.fn();
    render(<ProseListFields props={{ listType: { weight: '600' }, listSpace: '20px' }} set={set} />);
    fireEvent.change(screen.getByDisplayValue('20px'), { target: { value: '' } });
    expect(set).toHaveBeenLastCalledWith({ listType: { weight: '600' } });
    fireEvent.change(select('Weight'), { target: { value: '' } });
    expect(set).toHaveBeenLastCalledWith({ listSpace: '20px' });
  });
});
