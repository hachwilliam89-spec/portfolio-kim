'use client';

import { ThemeProvider } from './ThemeProvider';
import { MotionConfig } from 'framer-motion';

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <ThemeProvider>
            <MotionConfig reducedMotion="user">{children}</MotionConfig>
        </ThemeProvider>
    );
}
