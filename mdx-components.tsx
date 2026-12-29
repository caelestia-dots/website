import Link from 'next/link';
import type { MDXComponents } from 'mdx/types';
import { Callout } from '@/components/docs/mdx/callout';
import { CodeBlock } from '@/components/docs/mdx/code-block';
import { Heading } from '@/components/docs/mdx/heading';
import { Screenshot } from '@/components/docs/mdx/screenshot';
import { Setting } from '@/components/docs/mdx/setting';

const components = {
  a: Link,
  h2: Heading,
  pre: CodeBlock,
  Callout,
  Screenshot,
  Setting,
} satisfies MDXComponents;

export function useMDXComponents(): MDXComponents {
  return components;
}
