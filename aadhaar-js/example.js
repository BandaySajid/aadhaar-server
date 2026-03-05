import Aadhaar from './src/Aadhaar.js';
import { stdin as input, stdout as output } from 'process';
import readline from 'readline/promises';

(async function () {
    try {
        const myAdhaar = new Aadhaar({ aadhaarNumber: 'your_aadhaar_number' });

        console.log('Starting Aadhaar authentication flow...');
        const startStatus = await myAdhaar.start();
        console.log(startStatus.message); // Should log: Successfully generated One Time Password (OTP).

        const rl = readline.createInterface({ input, output });
        try {
            const otp = await rl.question('Enter the OTP: ');
            console.log('Your entered OTP is: ' + otp);
            
            const authStatus = await myAdhaar.authenticate(otp);
            console.log('Authentication successful:', authStatus);
            
            const userData = await myAdhaar.getUserData();
            console.log('User Data:', userData);
        } catch (err) {
            console.error('Authentication failed:', err.message);
            console.log('You have probably entered a wrong OTP or the session expired.');
        } finally {
            rl.close();
        }

    } catch (err) {
        console.error('An error occurred:', err.message);
    }
})();