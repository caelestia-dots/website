import { isValidElement, type ComponentProps, type ReactNode } from 'react';
import { slugify } from '@/lib/docs/headings';

const textOf = (node: ReactNode): string => {
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return typeof node === 'string' || typeof node === 'number' ? String(node) : '';
};

export const Heading = (props: ComponentProps<'h2'>) => (
  <h2
    id={slugify(textOf(props.children))}
    {...props}
  />
);
