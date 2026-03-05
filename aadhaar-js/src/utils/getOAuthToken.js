import proxyAxios from './axiosRequest.js';

const getOAuthToken = async ({ url, oAuthUrl, csrf, captcha, aadhaarNumber, otp, sessionCookie, code_verifier, headers }, proxy) => {
    const axiosInstance = proxyAxios(proxy);
    
    const data = {
        uid: aadhaarNumber,
        otp: otp,
    };
    
    try {
        const resp = await axiosInstance.post(url, data, {
            headers: {
                ...headers,
                "Cookie": sessionCookie,
                "content-type": "application/json"
            },
            maxRedirects: 0,
            validateStatus: function (status) {
                return status >= 200 && status <= 303; 
            }
        });

        if (resp.status === 200) {            
            if (!oAuthUrl) {
                throw new Error("oAuthUrl is missing, cannot proceed with authorization flow!");
            }

            const authResp = await axiosInstance.get(oAuthUrl, {
                headers: {
                    ...headers,
                    "Cookie": sessionCookie,
                    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
                    "Upgrade-Insecure-Requests": "1"
                },
                maxRedirects: 0,
                validateStatus: function (status) {
                    return status >= 200 && status <= 303;
                }
            });

            if (authResp.status === 303 && authResp.headers.location) {
                const locationHeader = authResp.headers.location;

                let code;
                try {
                    const urlObj = new URL(locationHeader);
                    code = urlObj.searchParams.get('code');
                } catch (e) {
                    throw new Error(`Error parsing location URL: ${e.message}`);
                }

                if (code) {
                    let finalHeaders = { 
                        ...headers,
                        'Accept': 'application/json, text/plain, */*',
                        'Referer': 'https://myaadhaar.uidai.gov.in/',
                        'Sec-Fetch-Site': 'same-site',
                        'sec-fetch-mode': 'cors',
                        'Sec-Fetch-Dest': 'empty',
                        'Connection': 'keep-alive',
                        'Origin': 'https://myaadhaar.uidai.gov.in'
                    };
                    delete finalHeaders['cookie'];
                    delete finalHeaders['cache-control'];
                    delete finalHeaders['sec-fetch-user'];

                    const finalTokenUrl = `https://tathya.uidai.gov.in/access/oauth/token?client_id=myAadhaar&grant_type=authorization_code&code_verifier=${code_verifier}&code=${code}`;

                    const finalResp = await axiosInstance.post(finalTokenUrl, null, {
                        headers: finalHeaders
                    });

                    return finalResp.data;
                } else {
                    throw new Error('Code not found in location header!');
                }
            } else {
                throw new Error(`Abnormal behaviour while obtaining authorization code! Expected 303 See Other but got: ${authResp.status}`);
            }
        } else {
            throw new Error(`Login failed, expected 200 but got: ${resp.status}`);
        }
    } catch (err) {
        if (err.response) {
            throw new Error(`OAuth token generation failed: ${err.response.status} - ${JSON.stringify(err.response.data)}`);
        }
        throw new Error(`OAuth token generation failed: ${err.message}`);
    }
}

export default getOAuthToken;