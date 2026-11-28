
const express = require('express');
const router = express.Router();

const {
    register,
    login,
} = require('../controllers/authController');

const authenticateToken = require('../middleware/authMiddleware');

// POST /api/auth/register
router.post('/register', register);

// POST /api/auth/login
router.post('/login', login);

// GET /api/auth/me - Get the authenticated user's profile
router.get('/me', authenticateToken, (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Authentication successful.',
        user: {
            id: req.user.id,
        },
    });
});

module.exports = router;
