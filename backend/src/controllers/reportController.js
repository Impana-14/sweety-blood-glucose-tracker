const pool = require('../config/db');

// Get daily glucose report for the authenticated user
const getDailyReport = async (req, res) => {
    try {
        const userId = req.user.id;
        const { date } = req.query;

        // Validate selected date
        if (!date) {
            return res.status(400).json({
                success: false,
                message: 'Please select a date.',
            });
        }

        if (
            typeof date !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid date.',
            });
        }

        const [year, month, day] = date.split('-').map(Number);
        const dateObject = new Date(Date.UTC(year, month - 1, day));

        if (
            dateObject.getUTCFullYear() !== year ||
            dateObject.getUTCMonth() !== month - 1 ||
            dateObject.getUTCDate() !== day
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid date.',
            });
        }

        // Retrieve readings for the selected date
        const result = await pool.query(
            `SELECT id,
                    TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
                    time_slot,
                    value,
                    created_at,
                    updated_at
             FROM readings
             WHERE user_id = $1
             AND reading_date = $2
             ORDER BY
                 CASE time_slot
                     WHEN 'Morning' THEN 1
                     WHEN 'After breakfast' THEN 2
                     WHEN 'After lunch' THEN 3
                     WHEN 'After dinner' THEN 4
                 END ASC`,
            [userId, date]
        );

        const readings = result.rows;

        // Friendly empty state
        if (readings.length === 0) {
            return res.status(200).json({
                success: true,
                date,
                count: 0,
                readings: [],
                summary: null,
                message: 'No glucose readings found for this date. Add a reading to view your daily report.',
            });
        }

        const values = readings.map((reading) => Number(reading.value));

        const highest = Math.max(...values);
        const lowest = Math.min(...values);
        const average = Number(
            (values.reduce((total, value) => total + value, 0) / values.length).toFixed(1)
        );

        return res.status(200).json({
            success: true,
            date,
            count: readings.length,
            readings,
            summary: {
                highest,
                lowest,
                average,
                totalReadings: readings.length,
            },
            message: 'Daily glucose report retrieved successfully.',
        });

    } catch (error) {
        console.error('Daily report error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to generate daily glucose report. Please try again.',
        });
    }
};

// Get month-to-date glucose report for the authenticated user
const getMonthToDateReport = async (req, res) => {
    try {
        const userId = req.user.id;
        const { date } = req.query;

        // Validate selected date
        if (!date) {
            return res.status(400).json({
                success: false,
                message: 'Please select a date.',
            });
        }

        if (
            typeof date !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid date.',
            });
        }

        const [year, month, day] = date.split('-').map(Number);
        const dateObject = new Date(Date.UTC(year, month - 1, day));

        if (
            dateObject.getUTCFullYear() !== year ||
            dateObject.getUTCMonth() !== month - 1 ||
            dateObject.getUTCDate() !== day
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid date.',
            });
        }

        // Calculate the first day of the selected month
        const startDate = `${year}-${String(month).padStart(2, '0')}-01`;

        // Retrieve readings from the first day through the selected date
        const result = await pool.query(
            `SELECT id,
                    TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
                    time_slot,
                    value,
                    created_at,
                    updated_at
             FROM readings
             WHERE user_id = $1
             AND reading_date BETWEEN $2 AND $3
             ORDER BY reading_date ASC,
                      CASE time_slot
                          WHEN 'Morning' THEN 1
                          WHEN 'After breakfast' THEN 2
                          WHEN 'After lunch' THEN 3
                          WHEN 'After dinner' THEN 4
                      END ASC`,
            [userId, startDate, date]
        );

        const readings = result.rows;

        // Friendly empty state
        if (readings.length === 0) {
            return res.status(200).json({
                success: true,
                startDate,
                endDate: date,
                count: 0,
                readings: [],
                summary: null,
                message: 'No glucose readings found for this period. Add a reading to view your report.',
            });
        }

        // Calculate report statistics
        const values = readings.map((reading) => Number(reading.value));

        const highest = Math.max(...values);
        const lowest = Math.min(...values);
        const average = Number(
            (
                values.reduce((total, value) => total + value, 0) /
                values.length
            ).toFixed(1)
        );

        return res.status(200).json({
            success: true,
            startDate,
            endDate: date,
            count: readings.length,
            readings,
            summary: {
                highest,
                lowest,
                average,
                totalReadings: readings.length,
            },
            message: 'Month-to-date glucose report retrieved successfully.',
        });

    } catch (error) {
        console.error('Month-to-date report error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to generate month-to-date report. Please try again.',
        });
    }
};

// Get previous month's glucose report
const getPreviousMonthReport = async (req, res) => {
    try {
        const { date } = req.query;

        // Validate selected date
        if (!date) {
            return res.status(400).json({
                success: false,
                message: 'Please select a date.',
            });
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid date in YYYY-MM-DD format.',
            });
        }

        const selectedDate = new Date(`${date}T00:00:00.000Z`);

        if (
            Number.isNaN(selectedDate.getTime()) ||
            selectedDate.toISOString().slice(0, 10) !== date
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid date.',
            });
        }

        // Calculate the complete previous month
        const firstDayOfCurrentMonth = new Date(Date.UTC(
            selectedDate.getUTCFullYear(),
            selectedDate.getUTCMonth(),
            1
        ));

        const previousMonthEnd = new Date(
            firstDayOfCurrentMonth.getTime() - 24 * 60 * 60 * 1000
        );

        const previousMonthStart = new Date(Date.UTC(
            previousMonthEnd.getUTCFullYear(),
            previousMonthEnd.getUTCMonth(),
            1
        ));

        const startDate = previousMonthStart.toISOString().slice(0, 10);
        const endDate = previousMonthEnd.toISOString().slice(0, 10);

        const userId = req.user.id;

        const result = await pool.query(
            `SELECT
                id,
                TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
                time_slot,
                value,
                created_at,
                updated_at
             FROM readings
             WHERE user_id = $1
             AND reading_date BETWEEN $2 AND $3
             ORDER BY reading_date ASC,
             CASE time_slot
                WHEN 'Morning' THEN 1
                WHEN 'After breakfast' THEN 2
                WHEN 'After lunch' THEN 3
                WHEN 'After dinner' THEN 4
             END ASC`,
            [userId, startDate, endDate]
        );

        const readings = result.rows;

        // Handle empty report
        if (readings.length === 0) {
            return res.status(200).json({
                success: true,
                startDate,
                endDate,
                count: 0,
                readings: [],
                summary: null,
                message: 'No glucose readings found for the previous month.',
            });
        }

        const values = readings.map((reading) => Number(reading.value));

        const highest = Math.max(...values);
        const lowest = Math.min(...values);
        const average = Number(
            (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)
        );

        return res.status(200).json({
            success: true,
            startDate,
            endDate,
            count: readings.length,
            readings,
            summary: {
                highest,
                lowest,
                average,
                totalReadings: readings.length,
            },
            message: 'Previous month glucose report retrieved successfully.',
        });
    } catch (error) {
        console.error('Previous month report error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve previous month report.',
        });
    }
};

module.exports = {
    getDailyReport,
    getMonthToDateReport,
    getPreviousMonthReport,
};