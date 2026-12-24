import { useCallback, useEffect, useState } from 'react';

type FrameRate = 60 | 120;

const SAMPLES = 30;
const FAST_REFRESH_RATE = 100;
const HIGH_FRAME_RATE_VIDEO = {
    contentType: 'video/mp4; codecs="avc1.640033"',
    width: 1920,
    height: 1080,
    bitrate: 4_000_000,
    framerate: 120,
};

const nextFrame = () => new Promise<number>(requestAnimationFrame);

async function measureRefreshRate() {
    const gaps: number[] = [];
    let last = await nextFrame();
    while (gaps.length < SAMPLES) {
        const now = await nextFrame();
        gaps.push(now - last);
        last = now;
    }
    return 1000 / gaps.sort((a, b) => a - b)[SAMPLES / 2];
}

async function pickFrameRate(): Promise<FrameRate> {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData || !navigator.mediaCapabilities) return 60;

    const { smooth, powerEfficient } = await navigator.mediaCapabilities.decodingInfo({
        type: 'file',
        video: HIGH_FRAME_RATE_VIDEO,
    });
    if (!smooth || !powerEfficient) return 60;
    return (await measureRefreshRate()) >= FAST_REFRESH_RATE ? 120 : 60;
}

/** Null until the frame rate is known, so only one version of a clip is ever downloaded. */
export function useFrameRate() {
    const [frameRate, setFrameRate] = useState<FrameRate | null>(null);
    const lower = useCallback(() => setFrameRate(60), []);

    useEffect(() => {
        let stale = false;
        pickFrameRate()
            .catch(() => 60 as const)
            .then((rate) => {
                if (!stale) setFrameRate(rate);
            });
        return () => {
            stale = true;
        };
    }, []);

    return [frameRate, lower] as const;
}
