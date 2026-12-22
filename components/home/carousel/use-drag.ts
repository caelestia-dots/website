import { useRef } from 'react';
import type { MouseEvent, PointerEvent } from 'react';

const THRESHOLD = 5;
const SAMPLE_WINDOW = 100;

interface DragCallbacks {
    onStart: () => void;
    onMove: (distance: number) => void;
    onEnd: (velocity: number) => void;
}

export const useDrag = ({ onStart, onMove, onEnd }: DragCallbacks) => {
    const phase = useRef<'idle' | 'pressed' | 'dragging' | 'released'>('idle');
    const origin = useRef(0);
    const samples = useRef<{ x: number; time: number }[]>([]);

    const sample = ({ clientX: x, timeStamp: time }: PointerEvent) => {
        samples.current = [
            ...samples.current.filter((previous) => time - previous.time <= SAMPLE_WINDOW),
            { x, time },
        ];
    };

    const velocity = () => {
        const [first, last] = [samples.current[0], samples.current[samples.current.length - 1]];
        return (last.x - first.x) / Math.max(1, last.time - first.time);
    };

    const onPointerDown = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        phase.current = 'pressed';
        origin.current = event.clientX;
        samples.current = [];
        sample(event);
    };

    const onPointerMove = (event: PointerEvent) => {
        const distance = event.clientX - origin.current;
        if (phase.current === 'pressed') {
            if (!(event.buttons & 1)) phase.current = 'idle';
            else if (Math.abs(distance) >= THRESHOLD) {
                phase.current = 'dragging';
                event.currentTarget.setPointerCapture(event.pointerId);
                onStart();
            }
        }
        sample(event);
        if (phase.current === 'dragging') onMove(distance);
    };

    const onPointerEnd = (event: PointerEvent) => {
        if (phase.current === 'dragging') {
            phase.current = 'released';
            sample(event);
            onEnd(velocity());
        } else phase.current = 'idle';
    };

    const onClickCapture = (event: MouseEvent) => {
        if (phase.current === 'released' && event.detail > 0) event.stopPropagation();
        phase.current = 'idle';
    };

    return {
        onPointerDown,
        onPointerMove,
        onPointerUp: onPointerEnd,
        onPointerCancel: onPointerEnd,
        onClickCapture,
    };
};
