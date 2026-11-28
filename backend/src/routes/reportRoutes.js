const express = require('express');
const router = express.Router();

const authenticateToken = require('../middleware/authMiddleware');

const {
    getDailyReport,
    getMonthToDateReport,
    getPreviousMonthReport,
} = require('../controllers/reportController');

router.use(authenticateToken);
router.get('/daily', getDailyReport);
router.get('/month-to-date', getMonthToDateReport);
router.get('/previous-month', getPreviousMonthReport);

module.exports = router;