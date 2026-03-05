import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import Aadhaar from './aadhaar-js/index.js';

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// In-memory store to keep track of Aadhaar instances for each session
const sessions = new Map();

// API to generate OTP
app.post('/api/aadhaar/start', async (req, res) => {
    const { aadhaarNumber, captchaLimit } = req.body;

    if (!aadhaarNumber) {
        return res.status(400).json({ error: 'aadhaarNumber is required' });
    }

    try {
        const myAdhaar = new Aadhaar({ aadhaarNumber, captchaLimit: captchaLimit || 7 });
        const startStatus = await myAdhaar.start();

        const sessionId = uuidv4();
        sessions.set(sessionId, myAdhaar);

        // Clean up session after 10 minutes to prevent memory leaks
        setTimeout(() => {
            sessions.delete(sessionId);
        }, 10 * 60 * 1000);

        res.json({
            success: true,
            sessionId,
            message: startStatus ? startStatus.message : 'Successfully generated One Time Password (OTP)'
        });
    } catch (error) {
        console.error('Error in /api/aadhaar/start:', error);
        res.status(500).json({ success: false, error: error.message || 'Failed to start Aadhaar flow' });
    }
});

// API to authenticate using the received OTP
app.post('/api/aadhaar/authenticate', async (req, res) => {
    const { sessionId, otp } = req.body;

    if (!sessionId || !otp) {
        return res.status(400).json({ error: 'sessionId and otp are required' });
    }

    const myAdhaar = sessions.get(sessionId);

    if (!myAdhaar) {
        return res.status(404).json({ error: 'Session not found or expired' });
    }

    try {
        const authStatus = await myAdhaar.authenticate(otp);
        res.json({
            success: true,
            authStatus,
            message: 'Authentication successful'
        });
    } catch (error) {
        console.error('Error in /api/aadhaar/authenticate:', error);
        res.status(500).json({ success: false, error: error.message || 'Authentication failed' });
    }
});

// API to fetch Aadhaar user data
app.post('/api/aadhaar/data', async (req, res) => {
    const { sessionId } = req.body;

    if (!sessionId) {
        return res.status(400).json({ error: 'sessionId is required' });
    }

    const myAdhaar = sessions.get(sessionId);

    if (!myAdhaar) {
        return res.status(404).json({ error: 'Session not found or expired' });
    }

    try {
        const userData = await myAdhaar.getUserData();
        res.json({
            success: true,
            userData,
            message: 'User data retrieved successfully'
        });
    } catch (error) {
        console.error('Error in /api/aadhaar/data:', error);
        res.status(500).json({ success: false, error: error.message || 'Failed to fetch user data' });
    }
});

// Basic health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'Aadhaar server is up and running' });
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});