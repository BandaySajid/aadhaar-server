import getCookies from './utils/verifyCookies.js';
import img_to_text from './utils/img_to_text.js';
import generateCaptcha from './utils/generateCaptcha.js';
import Token from './utils/generateToken.js';
import generateOTP from './utils/generateOTP.js';
import getProfile from './utils/getProfile.js';
import endpoints from './api/endpoints.js';

class Aadhaar {
    #proxy;
    #aadhaarNumber;
    #code_challenge;
    #code_verifier;
    #csrf;
    #uuid;
    #bearerToken;
    #sessionCookie;
    
    // Limits shouldn't be static so concurrent instances don't mess with each other.
    #captchaLimitConfig = { min: 5, max: 15 };
    #maxCaptchaLimit;
    #currentCaptchaCount = 0;

    constructor({ aadhaarNumber, captchaLimit = 7, proxy = null }) {
        this.#proxy = proxy;
        
        if (captchaLimit < this.#captchaLimitConfig.min || captchaLimit > this.#captchaLimitConfig.max) {
            throw new Error(`Captcha limit cannot be less than ${this.#captchaLimitConfig.min} and greater than ${this.#captchaLimitConfig.max}`);
        }
        
        if (!aadhaarNumber) {
            throw new Error('Aadhaar number needs to be passed as an argument');
        }
        
        this.#maxCaptchaLimit = captchaLimit;
        this.#aadhaarNumber = aadhaarNumber;
    }

    getMaxCaptchaLimit() {
        return this.#maxCaptchaLimit;
    }

    getCurrentCaptchaCount() {
        return this.#currentCaptchaCount;
    }

    canGenerateCaptcha() {
        return this.#currentCaptchaCount < this.#maxCaptchaLimit;
    }

    async #setSessionCookie() {
        try {
            this.auth = new Token();
            const codeAuth = await this.auth.generateCode();
            this.#code_challenge = codeAuth.codeChallenge;
            this.#code_verifier = codeAuth.codeVerifier;
            this.oAuthUrl = (endpoints.getCookies.url).replace('codeChallenge', this.#code_challenge);
            
            const csrf_and_cookie = await getCookies(this.oAuthUrl, this.#proxy, endpoints.getCookies.headers);
            this.#sessionCookie = csrf_and_cookie.sessionCookie;
            this.#csrf = csrf_and_cookie.csrf;
            this.#uuid = await this.auth.generateUUID();
        } catch (err) {
            throw new Error(`Failed to set session cookie: ${err.message}`);
        }
    }

    async #getCaptcha() {
        try {
            if (this.canGenerateCaptcha()) {
                const captchaResponse = await generateCaptcha(
                    endpoints.generateCaptcha.url, 
                    this.#sessionCookie, 
                    this.#proxy, 
                    endpoints.generateCaptcha.headers
                );

                this.#currentCaptchaCount += 1;
                
                if (captchaResponse.sessionActive) {
                    const parsed = typeof captchaResponse.message === 'string' ? JSON.parse(captchaResponse.message) : captchaResponse.message;
                    const captcha = {
                        base64: parsed.imageBase64,
                        transactionId: parsed.transactionId
                    };

                    const captchaValue = await img_to_text(captcha.base64);
                    
                    const otpStatus = await this.#getOTP(endpoints.generateOTP.url, captcha, captchaValue);
                    return { captchaValue, otpStatus };
                } else {
                    throw new Error('Session is not active!, source : ' + this.#sessionCookie);
                }
            } else {
                throw new Error(`Captcha generation limit exceeded. MaxLimit : ${this.#maxCaptchaLimit}`);
            }
        } catch (err) {
            throw err;
        }
    }

    async #getOTP(url, captcha, captchaValue) {
        try {
            const otpResp = await generateOTP({
                url,
                sessionCookie: this.#sessionCookie,
                aadhaarNumber: this.#aadhaarNumber,
                captchaTransactionId: captcha.transactionId,
                captchaValue,
                headers: endpoints.generateOTP.headers
            }, this.#proxy);

            if (otpResp.status) {
                this.captchaValue = captchaValue;
                return { status: 'success', message: otpResp.message };
            } else if (!otpResp.status && otpResp.message && otpResp.message.includes('Captcha')) {
                // Return explicitly instead of throwing, because we retry internally
                const retryResult = await this.#getCaptcha();
                return retryResult.otpStatus;
            } else {
                if (otpResp.message) {
                    throw new Error(otpResp.message);
                } else {
                    throw new Error('An error occurred while sending otp!');
                }
            }
        } catch (err) {
            throw err;
        }
    }

    async authenticate(otp) {
        try {
            if (!this.captchaValue) {
                throw new Error('Captcha value not set. Cannot authenticate without completing captcha step.');
            }

            const args = {
                captcha: this.captchaValue,
                aadhaarNumber: this.#aadhaarNumber,
                otp,
                url: endpoints.getOauthToken.url,
                oAuthUrl: this.oAuthUrl,
                sessionCookie: this.#sessionCookie,
                code_verifier: this.#code_verifier,
                headers: endpoints.getOauthToken.headers
            };

            if (Object.values(args).some(value => value === null || value === undefined)) {
                throw new Error('An error occurred because the value used to authenticate is null or undefined!');
            }
            
            const resp = await this.auth.getOAuthToken(args, this.#proxy);
            this.#bearerToken = resp.access_token;
            return resp;
        } catch (err) {
            throw err;
        }
    }

    async getUserData() {
        try {
            const args = {
                url: endpoints.getProfile.url,
                id: this.#uuid,
                aadhaarNumber: this.#aadhaarNumber,
                bearerToken: this.#bearerToken,
                headers: endpoints.getProfile.headers
            };
            const userData = await getProfile(args);
            return userData;
        } catch (err) {
            throw err;
        }
    }

    async start() {
        try {
            await this.#setSessionCookie();
            const result = await this.#getCaptcha();
            return result.otpStatus; // Resolve with the status from getOTP ({ status: 'success', message: ... })
        } catch (err) {
            throw err;
        }
    }
}

export default Aadhaar;