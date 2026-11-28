const express = require('express');
const router = express.Router();

const authenticateToken = require('../middleware/authMiddleware');

const {
    createReading,
    getReadings,
    updateReading,
    deleteReading,  
} = require('../controllers/readingController');

router.use(authenticateToken);
router.post('/', createReading);
router.get('/', getReadings);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);

module.exports = router;
