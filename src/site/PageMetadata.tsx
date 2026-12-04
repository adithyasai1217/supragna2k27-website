import { Children, isValidElement, type ReactNode } from 'react';

const DESCRIPTION = 'The official website of SUPRAGNA2K27. The premier national-level techno-cultural and management festival of Siddhartha Academy of Higher Education (VRSEC).';

/** React owns the active page metadata and removes it when that page unmounts. */
export default function PageMetadata({ children }: { children: ReactNode }) {
  const hasDescription = Children.toArray(children).some(child =>
    isValidElement<{ name?: string }>(child) && child.type === 'meta' && child.props.name === 'description');
  return <>{children}{!hasDescription && <meta name="description" content={DESCRIPTION} />}</>;
}
