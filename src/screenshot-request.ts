import { parseRegion, type CaptureOptions, type ScreenshotTarget } from './capture.ts';

interface ScreenshotRequest {
  target: ScreenshotTarget;
  options: CaptureOptions;
}

function isPixel(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) &&
    value >= -2_147_483_648 && value <= 2_147_483_647;
}

/** Resolve the requested target without silently expanding or changing its scope. */
export function parseScreenshotRequest(args: Record<string, unknown>): ScreenshotRequest | string {
  let target: ScreenshotTarget;
  const regionKeys = ['x', 'y', 'width', 'height'] as const;
  if (regionKeys.some((key) => args[key] !== undefined)) {
    for (const key of regionKeys) {
      if (args[key] !== undefined && !isPixel(args[key])) {
        return `${key} 要是物理像素整数，且不能超出 32 位坐标范围。`;
      }
    }
    const region = parseRegion(args);
    if (typeof region === 'string') return region;
    if (!isPixel(region.x + region.width) || !isPixel(region.y + region.height)) {
      return '截屏区域的右边或下边超出 32 位坐标范围。';
    }
    target = { target: 'region', region };
  } else if (args.hwnd !== undefined) {
    const hwnd = args.hwnd;
    if (typeof hwnd !== 'number' || !Number.isSafeInteger(hwnd) || hwnd <= 0) {
      return 'hwnd 要是 presence_windows 返回的正整数窗口句柄。';
    }
    target = { target: 'window', hwnd };
  } else if (args.target === 'full' || args.target === 'foreground') {
    target = { target: args.target };
  } else if (args.target === undefined) {
    target = { target: 'foreground' };
  } else {
    return 'target 只能是 foreground 或 full。';
  }
  return { target, options: { grid: args.grid === true, cursor: args.cursor !== false } };
}
