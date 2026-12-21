import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import HomeBlockGrid from '../components/home-block-grid';
import { HomeBlockId } from '../config/home-blocks';

const blocks = { tasks: <input aria-label="Task draft" />, wellness: <p>Wellness content</p>, meals: <p>Meals content</p>, habits: <p>Habits content</p> };
const order = () => screen.getAllByRole('region', { name: / block$/ }).map(node => node.getAttribute('aria-label'));

test('reads down the first column before the second, retains block state and restores saved moves', async () => {
  let saved: HomeBlockId[] | undefined;
  const save = jest.fn(async (next: HomeBlockId[]) => { saved = next; });
  const view = render(<HomeBlockGrid blocks={blocks} onSaveOrder={save} />);
  expect(order()).toEqual(['Tasks block', 'Meals block', 'Wellness block', 'Habits block']);
  expect(screen.getByRole('region', { name: 'Wellness block' }).getAttribute('class')).toContain('today-block-column-start');
  fireEvent.change(screen.getByLabelText('Task draft'), { target: { value: 'Keep my draft' } });
  fireEvent.click(screen.getByRole('button', { name: 'Edit homepage layout' }));
  expect((screen.getByRole('button', { name: 'Move Tasks earlier' }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Move Tasks later' }));
  expect(order()).toEqual(['Meals block', 'Tasks block', 'Wellness block', 'Habits block']);
  expect((screen.getByLabelText('Task draft') as HTMLInputElement).value).toBe('Keep my draft');
  fireEvent.click(screen.getByRole('button', { name: 'Save layout' }));
  await screen.findByRole('button', { name: 'Edit homepage layout' });
  expect(saved).toEqual(['meals', 'wellness', 'tasks', 'habits']);
  view.unmount();
  render(<HomeBlockGrid savedOrder={saved} blocks={blocks} onSaveOrder={save} />);
  expect(order()).toEqual(['Meals block', 'Tasks block', 'Wellness block', 'Habits block']);
});

test('dragging a handle moves a block to the drop position', () => {
  render(<HomeBlockGrid blocks={blocks} onSaveOrder={jest.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit homepage layout' }));
  const dataTransfer = { setData: jest.fn(), setDragImage: jest.fn(), effectAllowed: '', dropEffect: '' };
  fireEvent.dragStart(screen.getByRole('button', { name: 'Drag Habits' }), { dataTransfer });
  fireEvent.dragOver(screen.getByRole('region', { name: 'Tasks block' }), { dataTransfer });
  fireEvent.drop(screen.getByRole('region', { name: 'Tasks block' }), { dataTransfer });
  expect(order()).toEqual(['Habits block', 'Tasks block', 'Meals block', 'Wellness block']);
  expect(screen.getByRole('status').textContent).toContain('Habits moved to position 1 of 4');
});

test('cancel restores the order without saving and hidden blocks retain their saved position', () => {
  const save = jest.fn();
  const saved = ['meals', 'habits', 'tasks', 'wellness'];
  const view = render(<HomeBlockGrid savedOrder={saved} blocks={{ ...blocks, habits: null, meals: null }} onSaveOrder={save} />);
  expect(order()).toEqual(['Tasks block', 'Wellness block']);
  fireEvent.click(screen.getByRole('button', { name: 'Edit homepage layout' }));
  fireEvent.click(screen.getByRole('button', { name: 'Move Tasks later' }));
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(order()).toEqual(['Tasks block', 'Wellness block']);
  expect(save).not.toHaveBeenCalled();
  view.rerender(<HomeBlockGrid savedOrder={saved} blocks={blocks} onSaveOrder={save} />);
  expect(order()).toEqual(['Meals block', 'Tasks block', 'Habits block', 'Wellness block']);
});

test('a failed save retains the draft for retry and prevents changes during saving', async () => {
  let rejectSave: (error: Error) => void = () => {};
  const save = jest.fn().mockImplementationOnce(() => new Promise((resolve, reject) => { rejectSave = reject; })).mockResolvedValue(undefined);
  render(<HomeBlockGrid blocks={blocks} onSaveOrder={save} />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit homepage layout' }));
  fireEvent.click(screen.getByRole('button', { name: 'Move Habits earlier' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save layout' }));
  expect((screen.getByRole('button', { name: 'Cancel' }) as HTMLButtonElement).disabled).toBe(true);
  expect((screen.getByRole('button', { name: 'Move Tasks later' }) as HTMLButtonElement).disabled).toBe(true);
  rejectSave(new Error('Offline'));
  await screen.findByRole('alert');
  expect(order()).toEqual(['Tasks block', 'Meals block', 'Habits block', 'Wellness block']);
  fireEvent.click(screen.getByRole('button', { name: 'Save layout' }));
  await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
  await screen.findByRole('button', { name: 'Edit homepage layout' });
});

test('repairs incomplete or obsolete saved layouts without duplicating or losing blocks', () => {
  render(<HomeBlockGrid savedOrder={['habits', 'unknown', 'habits']} blocks={blocks} onSaveOrder={jest.fn()} />);
  expect(order()).toEqual(['Habits block', 'Wellness block', 'Tasks block', 'Meals block']);
});
