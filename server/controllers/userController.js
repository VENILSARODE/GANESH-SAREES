const User = require('../models/User');
const { logActivity } = require('../utils/auditLogger');

// @desc    Get all users (admin only)
// @route   GET /api/users
const getUsers = async (req, res) => {
  try {
    const { search, role } = req.query;
    const query = {};

    if (role) {
      query.role = role;
    }

    if (search && typeof search === 'string') {
      const sanitizedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { name: { $regex: sanitizedSearch, $options: 'i' } },
        { email: { $regex: sanitizedSearch, $options: 'i' } },
        { phone: { $regex: sanitizedSearch, $options: 'i' } }
      ];
    }

    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a user (admin only)
// @route   POST /api/users
const createUser = async (req, res) => {
  try {
    const { name, email, password, phone, role } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: role || 'customer'
    });

    await logActivity({
      action: 'STAFF_CREATED',
      module: 'STAFF',
      entityType: 'User',
      entityId: user._id,
      newValue: { name: user.name, email: user.email, role: user.role },
      actionType: 'Creation',
      reason: `User/Staff member created: ${user.name} (${user.role})`,
      user: req.user
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update a user (admin only)
// @route   PUT /api/users/:id
const updateUser = async (req, res) => {
  try {
    const { name, email, phone, role, password } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Check if email already exists for another user
    if (email && email !== user.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) {
        return res.status(400).json({ success: false, message: 'Email already in use' });
      }
      user.email = email;
    }

    const prevUser = { name: user.name, role: user.role, email: user.email };

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (role) user.role = role;
    if (password) user.password = password; // pre-save hook will hash it

    await user.save();

    await logActivity({
      action: 'STAFF_UPDATED',
      module: 'STAFF',
      entityType: 'User',
      entityId: user._id,
      previousValue: prevUser,
      newValue: { name: user.name, role: user.role, email: user.email },
      actionType: 'General Update',
      reason: `User/Staff member updated: ${user.name} (${user.role})`,
      user: req.user
    });

    res.json({
      success: true,
      message: 'User updated successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a user (admin only)
// @route   DELETE /api/users/:id
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Prevent deleting self
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }

    await User.findByIdAndDelete(req.params.id);

    await logActivity({
      action: 'STAFF_DELETED',
      module: 'STAFF',
      entityType: 'User',
      entityId: user._id,
      actionType: 'Deletion',
      reason: `User/Staff member removed: ${user.name} (${user.role})`,
      user: req.user
    });

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getUsers,
  createUser,
  updateUser,
  deleteUser
};
