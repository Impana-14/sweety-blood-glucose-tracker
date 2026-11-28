
const pool = require('../config/db');

// Create a new glucose reading
const createReading = async (req, res) => {
    try {
        const { reading_date, time_slot, value } = req.body;
        const userId = req.user.id;

        // Validate required fields
        if (!reading_date) {
            return res.status(400).json({
                success: false,
                message: 'Please select a date.',
            });
        }

        if (!time_slot) {
            return res.status(400).json({
                success: false,
                message: 'Please select a time slot.',
            });
        }

        // Validate glucose value
        if (value === undefined || value === null || value === '') {
            return res.status(400).json({
                success: false,
                message: 'Please enter a glucose value.',
            });
        }

        const glucoseValue = Number(value);

        if (
            !Number.isInteger(glucoseValue) ||
            glucoseValue < 40 ||
            glucoseValue > 600
        ) {
            return res.status(400).json({
                success: false,
                message: 'Value must be between 40 and 600 mg/dl.',
            });
        }

        // Validate date format and calendar date
        if (typeof reading_date !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(reading_date)) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid date.',
            });
        }

        const [year, month, day] = reading_date.split('-').map(Number);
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

        // Validate time slot
        const allowedSlots = [
            'Morning',
            'After breakfast',
            'After lunch',
            'After dinner',
        ];

        if (!allowedSlots.includes(time_slot)) {
            return res.status(400).json({
                success: false,
                message: 'Please select a valid time slot.',
            });
        }

        // Prevent future dates
        const dateCheck = await pool.query(
            'SELECT $1::date > CURRENT_DATE AS is_future',
            [reading_date]
        );

        if (dateCheck.rows[0].is_future) {
            return res.status(400).json({
                success: false,
                message: 'Date cannot be in the future.',
            });
        }
        // Check daily reading limit first
        const countResult = await pool.query(
            `SELECT COUNT(*) AS total
             FROM readings
             WHERE user_id = $1
             AND reading_date = $2`,
            [userId, reading_date]
        );

        if (Number(countResult.rows[0].total) >= 4) {
            return res.status(400).json({
                success: false,
                message: 'You can add only 4 readings per day.',
            });
        }

        // Check whether this user already has a reading for this slot and date
        const existingReading = await pool.query(
            `SELECT id FROM readings
             WHERE user_id = $1
             AND reading_date = $2
             AND time_slot = $3`,
            [userId, reading_date, time_slot]
        );

        if (existingReading.rows.length > 0) {
            const article = time_slot === 'Morning' ? 'a' : 'an';

            return res.status(409).json({
                success: false,
                message: `You already have ${article} ${time_slot} reading for this date.`,
            });
        }


        // Save reading in PostgreSQL
        const result = await pool.query(
            `INSERT INTO readings
                (user_id, reading_date, time_slot, value)
             VALUES ($1, $2, $3, $4)
             RETURNING id, reading_date, time_slot, value,
                       created_at, updated_at`,
            [userId, reading_date, time_slot, glucoseValue]
        );

        return res.status(201).json({
            success: true,
            message: 'Glucose reading added successfully.',
            reading: result.rows[0],
        });

    } catch (error) {
        // Handle duplicate slot/date constraint
        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: `You already have an ${req.body.time_slot} reading for this date.`,
            });
        }

        console.error('Create reading error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to add glucose reading. Please try again.',
        });
    }
};


// Get all glucose readings for the authenticated user

const getReadings = async (req, res) => {
    try {
        const userId = req.user.id;

        // Get and validate pagination parameters
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);

        const allowedLimits = [5, 10, 25, 50];
        const requestedLimit = parseInt(req.query.limit, 10) || 5;

        const limit = allowedLimits.includes(requestedLimit)
            ? requestedLimit
            : 5;

        const offset = (page - 1) * limit;

        // Get total number of readings for the logged-in user
        const countResult = await pool.query(
            'SELECT COUNT(*) FROM readings WHERE user_id = $1',
            [userId]
        );

        const totalReadings = Number(countResult.rows[0].count);
        const totalPages = Math.ceil(totalReadings / limit);

        // Get readings for the requested page
        const result = await pool.query(
            `SELECT id,
                TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
                time_slot,
                value,
                created_at,
                updated_at
             FROM readings
             WHERE user_id = $1
             ORDER BY reading_date DESC,
                      CASE time_slot
                          WHEN 'Morning' THEN 1
                          WHEN 'After breakfast' THEN 2
                          WHEN 'After lunch' THEN 3
                          WHEN 'After dinner' THEN 4
                      END ASC
             LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );

        return res.status(200).json({
            success: true,
            count: totalReadings,
            readings: result.rows,
            pagination: {
                currentPage: page,
                totalPages,
                totalReadings,
                limit,
            },
        });

    } catch (error) {
        console.error('Get readings error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve glucose readings. Please try again.',
        });
    }
};

// Update an existing glucose reading
const updateReading = async (req, res) => {
    try {
        const userId = req.user.id;
        const readingId = Number(req.params.id);
        const { reading_date, time_slot, value } = req.body;

        // Validate reading ID
        if (!Number.isInteger(readingId) || readingId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid reading ID.',
            });
        }

        // Check that the reading belongs to the logged-in user
        const existingReading = await pool.query(
            `SELECT id FROM readings
             WHERE id = $1 AND user_id = $2`,
            [readingId, userId]
        );

        if (existingReading.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Glucose reading not found.',
            });
        }

        // Validate required fields
        if (!reading_date) {
            return res.status(400).json({
                success: false,
                message: 'Please select a date.',
            });
        }

        if (!time_slot) {
            return res.status(400).json({
                success: false,
                message: 'Please select a time slot.',
            });
        }

        if (value === undefined || value === null || value === '') {
            return res.status(400).json({
                success: false,
                message: 'Please enter a glucose value.',
            });
        }

        // Validate glucose value
        const glucoseValue = Number(value);

        if (
            !Number.isInteger(glucoseValue) ||
            glucoseValue < 40 ||
            glucoseValue > 600
        ) {
            return res.status(400).json({
                success: false,
                message: 'Value must be between 40 and 600 mg/dl.',
            });
        }

        // Validate date format and calendar date
        if (
            typeof reading_date !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(reading_date)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid date.',
            });
        }

        const [year, month, day] = reading_date.split('-').map(Number);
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

        // Validate time slot
        const allowedSlots = [
            'Morning',
            'After breakfast',
            'After lunch',
            'After dinner',
        ];

        if (!allowedSlots.includes(time_slot)) {
            return res.status(400).json({
                success: false,
                message: 'Please select a valid time slot.',
            });
        }

        // Prevent future dates
        const dateCheck = await pool.query(
            'SELECT $1::date > CURRENT_DATE AS is_future',
            [reading_date]
        );

        if (dateCheck.rows[0].is_future) {
            return res.status(400).json({
                success: false,
                message: 'Date cannot be in the future.',
            });
        }

        // Enforce the maximum of four readings per day
        // Exclude the current reading from the count
        const countResult = await pool.query(
            `SELECT COUNT(*) AS total
             FROM readings
             WHERE user_id = $1
             AND reading_date = $2
             AND id <> $3`,
            [userId, reading_date, readingId]
        );

        if (Number(countResult.rows[0].total) >= 4) {
            return res.status(400).json({
                success: false,
                message: 'You can add only 4 readings per day.',
            });
        }

        // Prevent duplicate readings, excluding the current reading
        const duplicateCheck = await pool.query(
            `SELECT id FROM readings
             WHERE user_id = $1
             AND reading_date = $2
             AND time_slot = $3
             AND id <> $4`,
            [userId, reading_date, time_slot, readingId]
        );

        if (duplicateCheck.rows.length > 0) {
            const article = time_slot === 'Morning' ? 'a' : 'an';

            return res.status(409).json({
                success: false,
                message: `You already have ${article} ${time_slot} reading for this date.`,
            });
        }

        // Update the reading
        const result = await pool.query(
            `UPDATE readings
             SET reading_date = $1,
                 time_slot = $2,
                 value = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $4 AND user_id = $5
             RETURNING id,
                       TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
                       time_slot,
                       value,
                       created_at,
                       updated_at`,
            [reading_date, time_slot, glucoseValue, readingId, userId]
        );

        return res.status(200).json({
            success: true,
            message: 'Glucose reading updated successfully.',
            reading: result.rows[0],
        });

    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: 'A reading already exists for this date and time slot.',
            });
        }

        console.error('Update reading error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to update glucose reading. Please try again.',
        });
    }
};

// Delete an existing glucose reading
const deleteReading = async (req, res) => {
    try {
        const userId = req.user.id;
        const readingId = Number(req.params.id);

        // Validate reading ID
        if (!Number.isInteger(readingId) || readingId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid reading ID.',
            });
        }

        // Delete only if the reading belongs to the logged-in user
        const result = await pool.query(
            `DELETE FROM readings
             WHERE id = $1 AND user_id = $2
             RETURNING id`,
            [readingId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Glucose reading not found.',
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Glucose reading deleted successfully.',
        });

    } catch (error) {
        console.error('Delete reading error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to delete glucose reading. Please try again.',
        });
    }
};

module.exports = {
    createReading,
    getReadings,
    updateReading,
    deleteReading,
};
