import { formatRupiah } from '@/utils/format';
import { animate, useMotionValue, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

export default function AnimatedNumber({
    value = 0,
    format = 'rupiah',
    decimals = 0,
    prefix = '',
    suffix = '',
    duration = 0.65,
    className = '',
}) {
    const target = Number(value ?? 0);
    const shouldReduceMotion = useReducedMotion();
    const motionValue = useMotionValue(shouldReduceMotion ? target : 0);
    const [displayValue, setDisplayValue] = useState(
        shouldReduceMotion ? target : 0,
    );
    const previousTarget = useRef(shouldReduceMotion ? target : 0);

    useEffect(() => {
        if (Number.isNaN(target)) {
            setDisplayValue(0);
            return;
        }

        if (shouldReduceMotion) {
            motionValue.set(target);
            setDisplayValue(target);
            previousTarget.current = target;
            return;
        }

        motionValue.set(previousTarget.current);
        const controls = animate(motionValue, target, {
            duration,
            ease: [0.22, 1, 0.36, 1],
            onUpdate: (latest) => {
                setDisplayValue(latest);
            },
        });

        previousTarget.current = target;

        return () => controls.stop();
    }, [target, duration, shouldReduceMotion, motionValue]);

    const formatted = (() => {
        if (typeof format === 'function') {
            return format(displayValue);
        }

        if (format === 'rupiah') {
            return formatRupiah(displayValue);
        }

        return new Intl.NumberFormat('id-ID', {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
        }).format(displayValue);
    })();

    return (
        <span className={`tabular-nums ${className}`}>
            {prefix}
            {formatted}
            {suffix}
        </span>
    );
}
