import type { NextConfig } from 'next'
import { join } from 'node:path'

const config: NextConfig = { transpilePackages: ['@cleenfleet/shared', '@cleenfleet/types'], turbopack: { root: join(import.meta.dirname, '../..') } }
export default config
