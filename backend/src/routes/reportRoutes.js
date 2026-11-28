const express = require('express');
const router = express.Router();

const authenticateToken = require('../middleware/authMiddleware');

const {
    getDailyReport,
    getMonthToDateReport,
    getPreviousMonthReport,
} = require('../controllers/reportController');

// All report routes require authentication
router.use(authenticateToken);

// GET /api/reports/daily?date=2026-11-28
router.get('/daily', getDailyReport);

// GET /api/reports/month-to-date?date=2026-11-28
router.get('/month-to-date', getMonthToDateReport);

// GET /api/reports/previous-month?date=2026-11-28
router.get('/previous-month', getPreviousMonthReport);

module.exports = router;