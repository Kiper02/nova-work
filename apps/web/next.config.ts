export interface WebNextConfig {
  readonly reactStrictMode: boolean;
  readonly poweredByHeader: boolean;
  readonly apiBaseUrl: string;
}

export const nextConfig: WebNextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  apiBaseUrl: '/api/v1',
};

export default nextConfig;
