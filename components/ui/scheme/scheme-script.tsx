import { SCHEME_KEY, SCHEMES } from '@/lib/schemes';

/** Runs before the first paint, so a stored scheme never flashes the default. */
const applyStored = (key: string, schemes: readonly string[]) => {
  const stored = localStorage.getItem(key);
  if (stored && schemes.includes(stored)) document.documentElement.dataset.scheme = stored;
};

const code = `(${applyStored})(${JSON.stringify(SCHEME_KEY)},${JSON.stringify(SCHEMES)})`;

export const SchemeScript = () => <script dangerouslySetInnerHTML={{ __html: code }} />;
