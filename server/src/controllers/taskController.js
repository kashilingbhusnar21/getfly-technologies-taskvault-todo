const { Task, PRIORITIES } = require('../models/Task');
const { AppError } = require('../middleware/errorHandler');

/**
 * GET /api/tasks
 * Lists only the authenticated user's tasks with optional overview, priority, and search filters.
 */
async function getTasks(req, res, next) {
  try {
    const { status, priority, search } = req.query;
    const filter = { user: req.user._id };
    const now = new Date();

    if (status === 'pending') {
      filter.completed = false;
    } else if (status === 'completed') {
      filter.completed = true;
    } else if (status === 'overdue') {
      filter.completed = false;
      filter.dueDate = { $lt: now };
    } else if (status === 'upcoming') {
      filter.completed = false;
      filter.dueDate = { $gte: now };
    }

    if (priority && PRIORITIES.includes(priority)) {
      filter.priority = priority;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const tasks = await Task.find(filter).sort({ completed: 1, dueDate: 1 });
    return res.json({ success: true, data: tasks });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/tasks/stats
 * Returns pending, completed, overdue, and upcoming counts for the authenticated user only.
 */
async function getTaskStats(req, res, next) {
  try {
    const userId = req.user._id;
    const now = new Date();

    const [total, pending, completed, overdue, upcoming] = await Promise.all([
      Task.countDocuments({ user: userId }),
      Task.countDocuments({ user: userId, completed: false }),
      Task.countDocuments({ user: userId, completed: true }),
      Task.countDocuments({ user: userId, completed: false, dueDate: { $lt: now } }),
      Task.countDocuments({ user: userId, completed: false, dueDate: { $gte: now } }),
    ]);

    return res.json({
      success: true,
      data: { total, pending, completed, overdue, upcoming },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/tasks/:id
 * Fetches a single task only if it belongs to req.user._id.
 */
async function getTaskById(req, res, next) {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return next(new AppError('Task not found', 404));
    }
    return res.json({ success: true, data: task });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/tasks
 * Creates a task owned by req.user._id.
 */
async function createTask(req, res, next) {
  try {
    const { title, description, priority, dueDate } = req.body;
    const task = await Task.create({
      user: req.user._id,
      title,
      description,
      priority,
      dueDate,
    });

    return res.status(201).json({ success: true, data: task });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/tasks/:id
 * Updates a task only if it belongs to req.user._id.
 */
async function updateTask(req, res, next) {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return next(new AppError('Task not found', 404));
    }

    const allowedFields = ['title', 'description', 'priority', 'dueDate', 'completed'];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        task[field] = req.body[field];
      }
    }

    await task.save();
    return res.json({ success: true, data: task });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/tasks/:id
 * Deletes a task only if it belongs to req.user._id.
 */
async function deleteTask(req, res, next) {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return next(new AppError('Task not found', 404));
    }
    return res.json({ success: true, message: 'Task deleted successfully' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getTasks,
  getTaskStats,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
};
