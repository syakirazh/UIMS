declare module 'drizzle-kit' {
  export function defineConfig<T extends Record<string, any>>(config: T): T
}

declare module '@playwright/test' {
  export const devices: Record<string, Record<string, any>>
  export function defineConfig<T extends Record<string, any>>(config: T): T
  export const test: any
  export const expect: any
}
