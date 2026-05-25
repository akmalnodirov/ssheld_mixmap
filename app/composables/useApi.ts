import { useRuntimeConfig } from 'nuxt/app';
import { ApiUrls } from '../api/ApiUrls';

export function useApi() {
    const config = useRuntimeConfig();
    const baseURL = config.public.apiBaseUrl as string;

    async function get<T>(url: string, params?: Record<string, any>): Promise<T> {
        const res = await $fetch<{ successResult: T }>(url, { baseURL, method: 'GET', params });
        return res.successResult;
    }

    async function post<T>(url: string, params?: Record<string, any>): Promise<T> {
        const res = await $fetch<{ successResult: T }>(url, { baseURL, method: 'POST', params });
        return res.successResult;
    }

    return { get, post, ApiUrls };
}
