import { useRef } from 'react';
import type { MouseEvent, PointerEvent } from 'react';

const THRESHOLD = 5;

interface DragCallbacks {
    onStart: () => void;
    onMove: (distance: number) => void;
    onEnd: () => void;
}

export const useDrag = ({ onStart, onMove, onEnd }: DragCallbacks) => {
    const phase = useRef<'idle' | 'pressed' | 'dragging' | 'released'>('idle');
    const origin = useRef(0);

    const onPointerDown = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        phase.current = 'pressed';
        origin.current = event.clientX;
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
        if (phase.current === 'dragging') onMove(distance);
    };

    const onPointerEnd = () => {
        if (phase.current === 'dragging') {
            phase.current = 'released';
            onEnd();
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
