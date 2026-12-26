import axios from "axios";
import { runtimeConfig } from "./runtime";

const DEFAULT_TIMEOUT = 10_000;
const FILE_TRANSFER_TIMEOUT = 120_000;

/** Exports and imports handle many rows, so they get longer than other requests. */
export const requestTimeout = (url = "", timeout = DEFAULT_TIMEOUT) =>
  /\/(?:[\w-]+-)?(?:export|import)(?:[/?]|$)/.test(url)
    ? Math.max(timeout, FILE_TRANSFER_TIMEOUT)
    : timeout;

const apiClient = axios.create({
  baseURL: runtimeConfig.apiBaseUrl,
  timeout: DEFAULT_TIMEOUT,
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  config.timeout = requestTimeout(config.url, config.timeout);
  return config;
});

export default apiClient;
