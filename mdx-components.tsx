import type { MDXComponents } from 'mdx/types';
import { Callout } from '@/components/docs/mdx/callout';
import { CodeBlock } from '@/components/docs/mdx/code-block';
import { Heading } from '@/components/docs/mdx/heading';
import { Tab } from '@/components/docs/mdx/tab';
import { Tabs } from '@/components/docs/mdx/tabs';

const components = { h2: Heading, pre: CodeBlock, Callout, Tab, Tabs } satisfies MDXComponents;

export function useMDXComponents(): MDXComponents {
  return components;
}
