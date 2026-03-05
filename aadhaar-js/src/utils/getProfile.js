import proxyAxios from './axiosRequest.js';

const getProfile = async ({ url, id, bearerToken, aadhaarNumber, headers }) => {
    const axiosInstance = proxyAxios(null);
    
    const data = {
        uidNumber: aadhaarNumber,
    };
    
    try {
        const resp = await axiosInstance.post(url, data, {
            headers: {
                ...headers,
                'authorization': `Bearer ${bearerToken}`,
                'x-request-id': id
            }
        });
        return resp.data;
    } catch (err) {
        if (err.response) {
            throw new Error(`Profile fetch failed: ${err.response.status} - ${JSON.stringify(err.response.data)}`);
        }
        throw new Error(`Profile fetch failed: ${err.message}`);
    }
};

export default getProfile;