const express = require('express');
const Todo = require('../models/Todo');
const TodoOrder = require('../models/todo-order');
const { getAppUserId, requireAuth, requireTrustedOrigin } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.use(requireTrustedOrigin);

// Get user-specific todos
router.get('/', async (req, res) => {
  try {
    const userId = getAppUserId(req.user);
    const [userTodos, order] = await Promise.all([
      Todo.find({ userId }).sort({ completed: 1, priority: 1, createdAt: -1 }),
      TodoOrder.findById(userId)
    ]);
    const positions = new Map((order?.todoIds || []).map((id, index) => [id, index]));
    const todos = userTodos.map(todo => {
      const item = todo.toObject();
      // Existing per-task positions remain the fallback until the first reorder.
      if (order) item.sortOrder = positions.get(String(todo._id)) ?? null;
      return item;
    });
    if (order) todos.sort((a, b) => (a.sortOrder ?? Infinity) - (b.sortOrder ?? Infinity));
    res.json({ todos });
  } catch (error) {
    console.error('Error fetching todos:', error);
    res.status(500).json({ error: 'Failed to fetch todos' });
  }
});

// Create new todo
router.post('/', async (req, res) => {
  try {
    const { title, description, priority, date, time, tag } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const todo = new Todo({
      userId: getAppUserId(req.user),
      title,
      description: description || '',
      priority: priority || 'medium',
      date: date || '',
      time: time || '',
      tag: tag || ''
    });

    const savedTodo = await todo.save();

    res.status(201).json({ 
      message: 'Todo created successfully',
      todo: savedTodo
    });
  } catch (error) {
    console.error('Error creating todo:', error);
    res.status(500).json({ error: 'Failed to create todo' });
  }
});

// Save the user's manual task order for the inline planner list.
router.patch('/reorder', async (req, res) => {
  const { todoIds } = req.body;
  if (!Array.isArray(todoIds) || todoIds.some(id => typeof id !== 'string') || new Set(todoIds).size !== todoIds.length) {
    return res.status(400).json({ error: 'Provide a unique ordered list of task IDs.' });
  }

  try {
    const userId = getAppUserId(req.user);
    const userTodos = await Todo.find({ userId }).select('_id');
    if (userTodos.length !== todoIds.length || userTodos.some(todo => !todoIds.includes(String(todo._id)))) {
      return res.status(400).json({ error: 'The ordered task list does not match your tasks.' });
    }

    // No multi-document writes or transactions: either the whole order is
    // replaced, or the previous order remains intact. New/deleted tasks need
    // no second write; reads ignore removed IDs and append unordered tasks.
    const saveOrder = () => TodoOrder.findOneAndUpdate(
      { _id: userId }, { $set: { todoIds } }, { upsert: true, returnDocument: 'after', runValidators: true }
    );
    try {
      await saveOrder();
    } catch (error) {
      if (error.code !== 11000) throw error;
      // Two devices may save their first order concurrently.
      await saveOrder();
    }
    res.json({ message: 'Task order saved.' });
  } catch (error) {
    console.error('Error saving todo order:', error);
    res.status(500).json({ error: 'Failed to save task order.' });
  }
});

// Update todo
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, priority, completed, date, time, tag } = req.body;

    const userId = getAppUserId(req.user);
    const todo = await Todo.findOne({ _id: id, userId });
    
    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    const updateData = {};
    if (title !== undefined) 
      updateData.title = title;

    if (description !== undefined) 
      updateData.description = description;
    
    if (date !== undefined) 
      updateData.date = date;

    if (time !== undefined) 
      updateData.time = time;

    if (tag !== undefined) 
      updateData.tag = tag;

    if (priority !== undefined) 
      updateData.priority = priority;
    
    if (completed !== undefined) 
      updateData.completed = completed;

    const updatedTodo = await Todo.findOneAndUpdate(
      { _id: id, userId },
      updateData,
      { returnDocument: 'after', runValidators: true }
    );

    res.json({ 
      message: 'Todo updated successfully',
      todo: updatedTodo
    });
  } catch (error) {
    console.error('Error updating todo:', error);
    res.status(500).json({ error: 'Failed to update todo' });
  }
});

// Delete todo
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const userId = getAppUserId(req.user);
    const todo = await Todo.findOne({ _id: id, userId });
    
    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    await Todo.findOneAndDelete({ _id: id, userId });

    res.json({ message: 'Todo deleted successfully' });
  } catch (error) {
    console.error('Error deleting todo:', error);
    res.status(500).json({ error: 'Failed to delete todo' });
  }
});

module.exports = router;
