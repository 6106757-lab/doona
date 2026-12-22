import type {SVGProps} from 'react';
import IconSvg from './IconSvg';

export default function Power(props: SVGProps<SVGSVGElement>) {
  return (
    <IconSvg {...props}>
      <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" d="M10 2.5v6M5.6 5.1a6.5 6.5 0 1 0 8.8 0" />
    </IconSvg>
  );
}
