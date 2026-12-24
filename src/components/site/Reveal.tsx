import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ElementType, ReactNode } from 'react';

interface RevealProps {
    as?: ElementType;
    delay?: number;
    className?: string;
    children: ReactNode;
}

/** Fades its content up the first time it scrolls into view. */
export default function Reveal({ as: Tag = 'div', delay = 0, className = '', children }: RevealProps) {
    const ref = useRef<HTMLElement>(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const show = () => {
            setVisible(true);
            observer.disconnect();
            window.removeEventListener('scroll', check);
        };
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) show();
        }, { rootMargin: '0px 0px -8% 0px' });
        // A fast jump (End key, anchor link) can skip past without the observer firing
        const check = () => {
            if (el.getBoundingClientRect().top < window.innerHeight) show();
        };
        observer.observe(el);
        window.addEventListener('scroll', check, { passive: true });
        return () => {
            observer.disconnect();
            window.removeEventListener('scroll', check);
        };
    }, []);

    return (
        <Tag ref={ref} className={`reveal ${visible ? 'is-visible' : ''} ${className}`} style={{ '--delay': `${delay}ms` } as CSSProperties}>
            {children}
        </Tag>
    );
}
