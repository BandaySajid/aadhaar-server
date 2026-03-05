import proxyAxios from './axiosRequest.js';

const generateOTP = async ({ url, sessionCookie, captchaValue, captchaTransactionId, aadhaarNumber, headers }, proxy) => {
    const axiosInstance = proxyAxios(proxy);
    
    const data = { 
        uid: aadhaarNumber.toString('utf-8'), 
        captcha: captchaValue, 
        captchaTxnId: captchaTransactionId 
    };
    
    try {
        const resp = await axiosInstance.post(url, data, {
            headers: {
                ...headers,
                'Cookie': sessionCookie
            }
        });

        return resp.data;
    } catch (err) {
        if (err.response) {
            throw new Error(`OTP generation failed: ${err.response.status} - ${JSON.stringify(err.response.data)}`);
        }
        throw new Error(`OTP generation failed: ${err.message}`);
    }
};

export default generateOTP;