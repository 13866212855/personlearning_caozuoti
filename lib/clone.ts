/**
 * 兼容旧版校园机房浏览器（如 Chrome < 98、Edge < 98、360/QQ 浏览器旧内核等
 * 未实现 globalThis.structuredClone 的环境）的安全深拷贝工具。
 */
export function deepClone<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (typeof globalThis.structuredClone === 'function') {
    try {
      return globalThis.structuredClone(value);
    } catch {
      // 存在不可克隆字段或旧浏览器异常时回退到 JSON 深拷贝
    }
  }
  try {
    return JSON.parse(JSON.stringify(value)) as T;
  } catch {
    return Array.isArray(value)
      ? ([...value] as unknown as T)
      : ({ ...(value as Record<string, unknown>) } as T);
  }
}
