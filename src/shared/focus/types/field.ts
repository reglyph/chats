export type Field = HTMLInputElement | HTMLTextAreaElement;
export type FieldState<T> = {
  node: T | null;
  register: (node: T | null) => void;
};
