import proxyAxios from './axiosRequest.js';

const getCookies = async (url, proxy, headers) => {
    const axiosInstance = proxyAxios(proxy);
    try {
        const resp = await axiosInstance.get(url, {
            headers: { ...headers },
        });
        
        const setCookieHeader = resp.headers['set-cookie'];
        if (!setCookieHeader || setCookieHeader.length === 0) {
            throw new Error("No session cookie returned from server");
        }
        
        const sessionCookie = setCookieHeader[0].split(';')[0];
        
        const nextResp = await axiosInstance.get(url, {
            headers: {
                ...headers,
                "Cookie": sessionCookie
            }
        });

        // if (nextResp.data) {
        //     const html = nextResp.data;
        //     const sliced = html.slice(html.indexOf('_csrf'), html.indexOf('_csrf') + 55);
        //     const csrf = sliced.split('=')[1].split('"')[1];
        //     return {sessionCookie, csrf};
        // }
        
        return { sessionCookie };
    } catch (err) {
        if (err.response) {
            throw new Error(`Failed to get cookies: ${err.response.status} ${err.response.statusText}`);
        }
        throw new Error(`Failed to get cookies: ${err.message}`);
    }
};

export default getCookies;