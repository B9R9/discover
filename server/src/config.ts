const DEFAULT_PORT = 3000;
const DEFAULT_HOST = '127.0.0.1';

export function readHost(value: string | undefined): string {
  return value?.trim() || DEFAULT_HOST;
}

export function readPort(value: string | undefined): number {
  if (value === undefined || value === '') return DEFAULT_PORT;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: ${value}`);
  }
  return port;
}
