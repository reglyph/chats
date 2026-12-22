import { HighlightStyle } from '@codemirror/language';
import { javascript } from '@codemirror/lang-javascript';
import { tags as t } from '@lezer/highlight';

export const jsx = javascript({ jsx: true, typescript: true });
export const syntax = HighlightStyle.define([
  { tag: [t.keyword, t.modifier], class: 'token-keyword' },
  { tag: [t.tagName, t.className, t.typeName], class: 'token-type' },
  { tag: [t.attributeName, t.propertyName], class: 'token-property' },
  { tag: [t.variableName, t.labelName], class: 'token-variable' },
  { tag: [t.string, t.attributeValue], class: 'token-string' },
  { tag: [t.number, t.bool, t.null, t.atom], class: 'token-value' },
  { tag: [t.operator, t.angleBracket, t.punctuation], class: 'token-mark' },
  { tag: [t.brace, t.function(t.variableName)], class: 'token-function' },
  { tag: t.comment, class: 'token-comment' },
]);
