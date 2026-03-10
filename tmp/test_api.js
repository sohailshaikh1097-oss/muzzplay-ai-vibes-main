import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:5000/api';

async function testApi() {
    console.log('Testing Backend APIs...');

    try {
        // 1. Test Songs
        console.log('\n--- Testing /api/songs ---');
        const songRes = await fetch(`${BASE_URL}/songs`);
        if (songRes.ok) {
            const songs = await songRes.json();
            console.log(`Success: Found ${songs.length} songs.`);
        } else {
            console.error(`Failed: ${songRes.statusText}`);
        }

        // 2. Test AI Search
        console.log('\n--- Testing /api/ai/search ---');
        const aiRes = await fetch(`${BASE_URL}/ai/search`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: 'party' })
        });
        if (aiRes.ok) {
            const aiData = await aiRes.json();
            console.log(`Success: Found ${aiData.songs?.length || 0} AI recommended songs.`);
        } else {
            console.error(`Failed: ${aiRes.statusText}`);
        }

        // 3. Test Admin Login (Internal check)
        console.log('\n--- Testing /api/auth/admin-login ---');
        const authRes = await fetch(`${BASE_URL}/api/auth/admin-login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'admin@muzzplay.com', password: 'admin123' })
        });
        // Note: This might fail if the user already changed credentials, but it verifies the route exists.
        console.log(`Status: ${authRes.status}`);

    } catch (err) {
        console.error('Test script error:', err);
    }
}

testApi();
