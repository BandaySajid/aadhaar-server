import axios from 'axios';
import http from 'http';
import https from 'https';

export default function (proxies) {
    let httpProxies = [];
    let currentHttpProxyIndex = 0;

    if (proxies) {
        httpProxies = proxies.map(proxy => `${proxy.ip}:${parseInt(proxy.port)}`);
    }

    const axiosInstance = axios.create({
        httpAgent: new http.Agent({ keepAlive: true }),
        httpsAgent: new https.Agent({ keepAlive: true }),
        proxy: false,
        retry: 3,
        retryDelay: (retryCount) => {
            return Math.pow(2, retryCount) * 1000;
        },
    });

    axiosInstance.interceptors.request.use((config) => {
        if (httpProxies.length > 0) {
            currentHttpProxyIndex = Math.ceil(Math.random() * httpProxies.length);
            config.proxy = {
                host: httpProxies[currentHttpProxyIndex].split(':')[0],
                port: httpProxies[currentHttpProxyIndex].split(':')[1],
            };
            console.log('using proxy', config.proxy)
        }
        return config;
    });

    axiosInstance.interceptors.response.use(null, (error) => {
        if (error && error.code === 'ECONNRESET') {
            let proxyIndex = -1;
            if (error.config && error.config.proxy && error.config.proxy.host) {
                proxyIndex = httpProxies.indexOf(
                    `http://${error.config.proxy.host}:${error.config.proxy.port}`
                );
            }
            if (proxyIndex > -1) {
                if (
                    httpProxies.length > 0 &&
                    (!error.config.url.startsWith('https') || proxyIndex === currentHttpProxyIndex)
                ) {
                    currentHttpProxyIndex = (currentHttpProxyIndex + 1) % httpProxies.length;
                    console.log(`Switching to HTTP proxy ${httpProxies[currentHttpProxyIndex]}`);
                }
                const newConfig = { ...error.config };
                delete newConfig.proxy;
                return axiosInstance.request(newConfig);
            }
        }
        return Promise.reject(error);
    });

    return axiosInstance;
};
