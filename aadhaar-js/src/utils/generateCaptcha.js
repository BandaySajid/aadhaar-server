import proxyAxios from './axiosRequest.js';

const generateCaptcha = async (url, sessionCookie, proxy, headers) => {
    const axiosInstance = proxyAxios(proxy);
    try {
        const resp = await axiosInstance.get(url, {
            headers: {
                ...headers,
                'Cookie': sessionCookie
            }
        });
        return resp.data;
    } catch (err) {
        if (err.response) {
            throw new Error(`Captcha generation failed: ${err.response.status} - ${JSON.stringify(err.response.data)}`);
        }
        throw new Error(`Captcha generation failed: ${err.message}`);
    }
};

export default generateCaptcha;