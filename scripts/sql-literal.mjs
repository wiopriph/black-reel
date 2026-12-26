export function literal(value) {
  if (value === null) {
    return 'NULL';
  }
  if (typeof value === 'number' || typeof value === 'bigint') {
    return String(value);
  }
  if (ArrayBuffer.isView(value)) {
    return `X'${Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString('hex')}'`;
  }
  const text = String(value);
  if (text.includes('\0')) {
    return `CAST(X'${Buffer.from(text).toString('hex')}' AS TEXT)`;
  }
  return `'${text.replaceAll("'", "''")}'`;
}
