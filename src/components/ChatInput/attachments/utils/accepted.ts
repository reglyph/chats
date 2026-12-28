import type { FilePolicy } from '../../../../types/index.js';

export function accepted(file: File, { accept, maxBytes }: FilePolicy) {
  return (
    file.size > 0 &&
    file.size <= maxBytes &&
    accept.some((value) => {
      const rule = value.toLowerCase();

      if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);

      return (
        rule === '*/*' ||
        rule === file.type ||
        (rule.endsWith('/*') && file.type.startsWith(rule.slice(0, -1)))
      );
    })
  );
}
