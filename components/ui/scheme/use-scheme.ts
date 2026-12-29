'use client';

import { useSyncExternalStore } from 'react';
import { DEFAULT_SCHEME, SCHEME_KEY, type Scheme } from '@/lib/schemes';

const subscribe = (onChange: () => void) => {
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, { attributeFilter: ['data-scheme'] });
    return () => observer.disconnect();
};

const current = () => (document.documentElement.dataset.scheme as Scheme) ?? DEFAULT_SCHEME;

export const setScheme = (scheme: Scheme) => {
    document.documentElement.dataset.scheme = scheme;
    localStorage.setItem(SCHEME_KEY, scheme);
};

export const useScheme = () => useSyncExternalStore(subscribe, current, () => DEFAULT_SCHEME);
