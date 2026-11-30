import { createHash } from 'node:crypto';

export const BUCKET_NAME_PATTERN = /^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/;
export const PAYLOAD_HASH = createHash('sha256').update('', 'utf8').digest('hex');
