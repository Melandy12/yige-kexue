const env = import.meta.env as unknown as Record<string, string | undefined>;

/** 应用根路径，public/ 下的资源一律用它拼 */
export const BASE = (env.MIAODA_CLIENT_BASE_PATH || '').replace(/\/$/, '') + '/';
