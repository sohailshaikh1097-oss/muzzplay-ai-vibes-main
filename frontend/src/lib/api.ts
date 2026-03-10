const BASE_URL = import.meta.env.VITE_API_URL || '';
const API_URL = `${BASE_URL}/api`;

export const getMediaUrl = (path?: string | null) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${BASE_URL}${cleanPath}`;
};

export const api = {
    get: async (endpoint: string, options: any = {}) => {
        const token = localStorage.getItem('token');
        const headers = {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        };
        const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
        if (!res.ok) {
            let err;
            try { err = await res.json(); } catch (e) { }
            throw new Error(err?.error || res.statusText);
        }
        return res.json();
    },
    post: async (endpoint: string, body: any, options: any = {}) => {
        const token = localStorage.getItem('token');
        const isFormData = body instanceof FormData;
        const headers = {
            ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        };
        const payload = isFormData ? body : JSON.stringify(body);
        const res = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            body: payload,
            ...options,
            headers
        });
        if (!res.ok) {
            let err;
            try { err = await res.json(); } catch (e) { }
            throw new Error(err?.error || res.statusText);
        }
        return res.json();
    },
    put: async (endpoint: string, body: any, options: any = {}) => {
        const token = localStorage.getItem('token');
        const isFormData = body instanceof FormData;
        const headers = {
            ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        };
        const payload = isFormData ? body : JSON.stringify(body);
        const res = await fetch(`${API_URL}${endpoint}`, {
            method: 'PUT',
            body: payload,
            ...options,
            headers
        });
        if (!res.ok) {
            let err;
            try { err = await res.json(); } catch (e) { }
            throw new Error(err?.error || res.statusText);
        }
        return res.json();
    },
    delete: async (endpoint: string, options: any = {}) => {
        const token = localStorage.getItem('token');
        const headers = {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        };
        const res = await fetch(`${API_URL}${endpoint}`, { ...options, method: 'DELETE', headers });
        if (!res.ok) {
            let err;
            try { err = await res.json(); } catch (e) { }
            throw new Error(err?.error || res.statusText);
        }
        return res.json();
    }
};
