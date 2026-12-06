export const API_GLOBAL_PREFIX = 'api/v1';
export const SWAGGER_DOCS_PATH = 'api/docs';
export const SWAGGER_NO_CACHE_PATHS: readonly string[] = [
  `/${SWAGGER_DOCS_PATH}`,
  `/${SWAGGER_DOCS_PATH}-json`,
  `/${SWAGGER_DOCS_PATH}-yaml`,
];

export const API_ROUTE_PREFIX = {
  ADMIN: 'admin',
  PUBLIC: 'public',
} as const;
