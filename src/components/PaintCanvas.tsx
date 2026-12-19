import { useEffect, useRef } from 'react';
import { initPaintBg } from '@/lib/paint';

interface Props {
  colors?: string[];
  count?: number;
  opacity?: number;
  className?: string;
  style?: React.CSSProperties;
}

export default function PaintCanvas({ colors, count, opacity, className='', style }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    return initPaintBg(ref.current, { colors, count, opacity });
  }, []);
  return <canvas ref={ref} className={className} style={{
    position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none', ...style
  }} />;
}
