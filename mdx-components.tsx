import type { MDXComponents } from 'mdx/types';
import { Heading } from '@/components/docs/mdx/heading';

const components = { h2: Heading } satisfies MDXComponents;

export function useMDXComponents(): MDXComponents {
  return components;
}
