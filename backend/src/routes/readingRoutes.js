
const express = require('express');
const router = express.Router();

const authenticateToken = require('../middleware/authMiddleware');

const {
    createReading,
    getReadings,
    updateReading,
    deleteReading,  
} = require('../controllers/readingController');

// All reading routes require authentication
router.use(authenticateToken);

// POST /api/readings - Create a glucose reading
router.post('/', createReading);

// GET /api/readings - Get all readings for the authenticated user
router.get('/', getReadings);

// PUT /api/readings/:id - Update a glucose reading
router.put('/:id', updateReading);

// DELETE /api/readings/:id - Delete a glucose reading
router.delete('/:id', deleteReading);

module.exports = router;
