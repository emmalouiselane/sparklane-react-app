import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import TodoList from '../components/todo-list';
import { apiClient } from '../helpers/auth';
import { Todo } from '../interfaces/Todo';

jest.mock('../helpers/auth', () => ({
  apiClient: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
}));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));
const api = apiClient as jest.Mocked<typeof apiClient>;
let records: Todo[];

beforeEach(() => {
  records = [];
  api.get.mockImplementation(async () => ({
    data: { todos: records.map((record) => ({ ...record })) },
  }));
  api.post.mockImplementation(async (_url, payload) => {
    const task = payload as Omit<Todo, '_id' | 'completed' | 'createdAt' | 'updatedAt'>;
    const record = {
      _id: 'task-1',
      completed: false,
      createdAt: '2026-12-21',
      updatedAt: '2026-12-21',
      ...task,
    };
    records.push(record);
    return { data: { todo: record } };
  });
  api.put.mockImplementation(async (_url, payload) => {
    records[0] = { ...records[0], ...(payload as Partial<Todo>) };
    return { data: { todo: records[0] } };
  });
});
afterEach(() => jest.resetAllMocks());

test('adds an undated task from a selected day and keeps it visible on other days', async () => {
  const { rerender } = render(<TodoList inlineEditing selectedDate="2026-12-21" />);
  const title = await screen.findByRole('textbox', { name: 'New to-do item' });
  expect((screen.getByLabelText('New task date (optional)') as HTMLInputElement).value).toBe('');
  fireEvent.change(title, { target: { value: 'A task without a deadline' } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
  });
  expect(api.post).toHaveBeenCalledWith(
    '/api/todos',
    expect.objectContaining({ title: 'A task without a deadline', date: '' })
  );
  await screen.findByRole('textbox', { name: 'Task name: A task without a deadline' });
  rerender(<TodoList inlineEditing selectedDate="2026-12-22" />);
  expect(
    screen.getByRole('textbox', { name: 'Task name: A task without a deadline' })
  ).toBeTruthy();
  expect((screen.getByLabelText('New task date (optional)') as HTMLInputElement).value).toBe('');
});

test('an explicit new-task date can be cleared without the selected day restoring it', async () => {
  const { rerender } = render(<TodoList inlineEditing selectedDate="2026-12-21" />);
  await screen.findByRole('textbox', { name: 'New to-do item' });
  const date = screen.getByLabelText('New task date (optional)') as HTMLInputElement;
  fireEvent.change(date, { target: { value: '2026-12-23' } });
  rerender(<TodoList inlineEditing selectedDate="2026-12-22" />);
  expect(date.value).toBe('2026-12-23');
  fireEvent.click(screen.getByRole('button', { name: 'No date' }));
  expect(date.value).toBe('');
  fireEvent.change(screen.getByRole('textbox', { name: 'New to-do item' }), {
    target: { value: 'Any day' },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
  });
  expect(api.post).toHaveBeenCalledWith(
    '/api/todos',
    expect.objectContaining({ title: 'Any day', date: '' })
  );
});

test('dated tasks still save their chosen date and the next task starts undated', async () => {
  render(<TodoList inlineEditing selectedDate="2026-12-21" />);
  fireEvent.change(await screen.findByRole('textbox', { name: 'New to-do item' }), {
    target: { value: 'Monday task' },
  });
  const date = screen.getByLabelText('New task date (optional)') as HTMLInputElement;
  fireEvent.change(date, { target: { value: '2026-12-21' } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
  });
  expect(api.post).toHaveBeenCalledWith(
    '/api/todos',
    expect.objectContaining({ date: '2026-12-21' })
  );
  expect(date.value).toBe('');
});

test('the task modal can create an undated task and remove a date from an existing task', async () => {
  const { unmount } = render(<TodoList selectedDate="2026-12-21" />);
  await waitFor(() => expect(api.get).toHaveBeenCalled());
  fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.change(within(dialog).getByPlaceholderText('Enter task title'), {
    target: { value: 'Optional date' },
  });
  expect((within(dialog).getByLabelText('Date (optional)') as HTMLInputElement).value).toBe('');
  await act(async () => {
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create Task' }));
  });
  expect(api.post).toHaveBeenCalledWith('/api/todos', expect.objectContaining({ date: '' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  unmount();
  records[0].date = '2026-12-21';
  render(<TodoList selectedDate="2026-12-21" />);
  fireEvent.click(screen.getByRole('button', { name: 'Manage tasks' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Optional date' }));
  const editDialog = await screen.findByRole('dialog');
  expect((within(editDialog).getByLabelText('Date (optional)') as HTMLInputElement).value).toBe(
    '2026-12-21'
  );
  fireEvent.click(within(editDialog).getByRole('button', { name: 'No date' }));
  await act(async () => {
    fireEvent.click(within(editDialog).getByRole('button', { name: 'Update Task' }));
  });
  expect(api.put).toHaveBeenCalledWith('/api/todos/task-1', expect.objectContaining({ date: '' }));
});

test('switching days ignores a late calendar response for the previous day', async () => {
  const pending: ((value: any) => void)[] = [];
  api.get.mockImplementation(async (url) => {
    if (url === '/api/todos') return { data: { todos: [] } };
    return new Promise((resolve) => {
      pending.push(resolve);
    });
  });
  const { rerender } = render(<TodoList includeCalendarEvents selectedDate="2026-12-21" />);
  await waitFor(() => expect(pending).toHaveLength(1));
  rerender(<TodoList includeCalendarEvents selectedDate="2026-12-22" />);
  await waitFor(() => expect(pending).toHaveLength(2));
  const event = {
    id: 'calendar',
    title: 'Tuesday appointment',
    start: { dateTime: '2026-12-22T10:00:00Z' },
    status: 'confirmed',
  };
  await act(async () => pending[1]({ data: { events: [event] } }));
  expect(screen.getByText('Tuesday appointment')).toBeTruthy();
  await act(async () =>
    pending[0]({ data: { events: [{ ...event, title: 'Monday appointment' }] } })
  );
  expect(screen.queryByText('Monday appointment')).toBeNull();
  expect(screen.getByText('Tuesday appointment')).toBeTruthy();
});

test('calendar failures are visible and do not imply an empty calendar', async () => {
  api.get.mockImplementation(async (url) => {
    if (url === '/api/todos') return { data: { todos: [] } };
    throw new Error('Offline');
  });
  render(<TodoList includeCalendarEvents />);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Calendar priorities could not be loaded'
  );
  expect(screen.queryByText('No tasks yet')).toBeNull();
});

test('successive inline edits to a task are sent in order', async () => {
  records = [
    {
      _id: 'task-1',
      title: 'Original task',
      description: '',
      priority: 'medium',
      completed: false,
    } as Todo,
  ];
  let finish!: () => void;
  api.put.mockImplementationOnce(
    (_url, payload) =>
      new Promise((resolve) => {
        finish = () => {
          records[0] = { ...records[0], ...(payload as Partial<Todo>) };
          resolve({ data: { todo: records[0] } });
        };
      })
  );
  render(<TodoList inlineEditing />);
  const priority = await screen.findByRole('combobox', { name: /priority/i });
  fireEvent.change(priority, { target: { value: 'high' } });
  await waitFor(() => expect(api.put).toHaveBeenCalledTimes(1));
  fireEvent.change(priority, { target: { value: 'low' } });
  expect(api.put).toHaveBeenCalledTimes(1);
  await act(async () => finish());
  await waitFor(() => expect(api.put).toHaveBeenCalledTimes(2));
  expect(api.put.mock.calls[1][1]).toEqual({ priority: 'low' });
  await waitFor(() => expect(priority).toHaveValue('low'));
});
