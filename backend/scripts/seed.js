
const bcrypt = require('bcrypt');
const pool = require('../src/config/db');

async function seedDatabase() {
    try {
        const demoEmail = 'demo@sweety.local';
        const demoPassword = 'SweetyDemo@123';

        // Find or create the demo user
        let userResult = await pool.query(
            'SELECT id FROM users WHERE email = $1',
            [demoEmail]
        );

        let userId;

        if (userResult.rows.length > 0) {
            userId = userResult.rows[0].id;
            console.log('Demo user already exists.');
        } else {
            const passwordHash = await bcrypt.hash(demoPassword, 12);

            userResult = await pool.query(
                `INSERT INTO users (name, email, password_hash)
                 VALUES ($1, $2, $3)
                 RETURNING id`,
                ['Sweety Demo', demoEmail, passwordHash]
            );

            userId = userResult.rows[0].id;
            console.log('Demo user created.');
        }

        // Sample readings: today and yesterday
        const sampleReadings = [
            { date: 'CURRENT_DATE', slot: 'Morning', value: 120 },
            { date: 'CURRENT_DATE', slot: 'After breakfast', value: 150 },
            { date: 'CURRENT_DATE', slot: 'After lunch', value: 135 },
            { date: 'CURRENT_DATE', slot: 'After dinner', value: 125 },
            { date: 'CURRENT_DATE - INTERVAL \'1 day\'', slot: 'Morning', value: 115 }
        ];

        for (const reading of sampleReadings) {
            const existing = await pool.query(
                `SELECT id FROM readings
                 WHERE user_id = $1
                   AND reading_date = (${reading.date})::date
                   AND time_slot = $2`,
                [userId, reading.slot]
            );

            if (existing.rows.length === 0) {
                await pool.query(
                    `INSERT INTO readings
                     (user_id, reading_date, time_slot, value)
                     VALUES ($1, (${reading.date})::date, $2, $3)`,
                    [userId, reading.slot, reading.value]
                );

                console.log(`Added ${reading.slot} reading.`);
            } else {
                console.log(`Skipped existing ${reading.slot} reading.`);
            }
        }

        console.log('\nDatabase seeding completed.');
        console.log('Demo email:', demoEmail);
        console.log('Demo password:', demoPassword);

    } catch (error) {
        console.error('Seeding failed:', error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

seedDatabase();
