import getOAuth from './getOAuthToken.js';
import randomstring from 'randomstring';
import jsSha256 from 'js-sha256';
const { sha256 } = jsSha256;
import CryptoJS from 'crypto-js';
import { v4 as uuidv4 } from 'uuid';

class Token {
    constructor(algorithm = null) {
        this.algorithm = algorithm;
    }

    async #generateCodeChallenge() {
        try {
            const codeVerifier = randomstring.generate(128);
            const encodedWord = CryptoJS.enc.Utf8.parse(sha256(codeVerifier));
            const codeChallenge = CryptoJS.enc.Base64.stringify(encodedWord);
            return { codeChallenge, codeVerifier };
        } catch (err) {
            throw new Error(`Failed to generate code challenge: ${err.message}`);
        }
    }

    async generateCode() {
        try {
            return await this.#generateCodeChallenge();
        } catch (err) {
            throw new Error(`Failed to generate token code: ${err.message}`);
        }
    }

    async getOAuthToken(args, proxy) {
        return await getOAuth(args, proxy);
    }

    async generateUUID() {
        return uuidv4();
    }
}

export default Token;