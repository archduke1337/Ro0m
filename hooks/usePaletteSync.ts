'use client';

import { useEffect, useCallback, useRef } from 'react';

export const usePaletteSync = (enabled: boolean) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Save original CSS custom property values to restore on disable
  const originalValuesRef = useRef<{ accent: string; accentMuted: string } | null>(null);

  const saveOriginalValues = useCallback(() => {
    if (originalValuesRef.current) return;
    const style = document.documentElement.style;
    originalValuesRef.current = {
      accent: style.getPropertyValue('--accent-primary') || '255, 255, 255',
      accentMuted: style.getPropertyValue('--accent-primary-muted') || '255, 255, 255, 0.15',
    };
  }, []);

  const restoreOriginalValues = useCallback(() => {
    if (!originalValuesRef.current) return;
    document.documentElement.style.setProperty('--accent-primary', originalValuesRef.current.accent);
    document.documentElement.style.setProperty('--accent-primary-muted', originalValuesRef.current.accentMuted);
  }, []);

  const extractColor = useCallback(() => {
    // Find the local video element - prefer Stream SDK's local participant marker
    const videoElements = document.querySelectorAll('video');
    let targetVideo: HTMLVideoElement | null = null;
    
    // First, try to find the local participant's video by Stream SDK class
    for (const v of Array.from(videoElements)) {
      const parent = v.closest('[class*="local"]');
      if (parent && v.readyState >= 2 && !v.paused && v.videoWidth > 0) {
        targetVideo = v;
        break;
      }
    }
    
    // Fallback: find any active video that's not cross-origin tainted
    if (!targetVideo) {
      for (const v of Array.from(videoElements)) {
        if (v.readyState >= 2 && !v.paused && v.videoWidth > 0) {
          targetVideo = v;
          break;
        }
      }
    }

    if (!targetVideo || !enabled) return;

    saveOriginalValues();

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
    }

    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return;

    let imageData: ImageData;
    try {
      // Small dimensions for performance
      canvas.width = 10;
      canvas.height = 10;
      context.drawImage(targetVideo, 0, 0, 10, 10);
      imageData = context.getImageData(0, 0, 10, 10);
    } catch {
      // Canvas may be tainted by cross-origin video (e.g., remote participant)
      return;
    }

    let r = 0, g = 0, b = 0;
    for (let i = 0; i < imageData.data.length; i += 4) {
      r += imageData.data[i];
      g += imageData.data[i + 1];
      b += imageData.data[i + 2];
    }

    const count = imageData.data.length / 4;
    const avgR = Math.round(r / count);
    const avgG = Math.round(g / count);
    const avgB = Math.round(b / count);

    // Relative luminance for better perceptual check
    const luminance = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;
    
    // Default to white if too dark or too light
    if (luminance < 25 || luminance > 230) {
      document.documentElement.style.setProperty('--accent-primary', '255, 255, 255');
      document.documentElement.style.setProperty('--accent-primary-muted', '255, 255, 255, 0.15');
      return;
    }

    document.documentElement.style.setProperty('--accent-primary', `${avgR}, ${avgG}, ${avgB}`);
    document.documentElement.style.setProperty('--accent-primary-muted', `${avgR}, ${avgG}, ${avgB}, 0.15`);
  }, [enabled, saveOriginalValues]);

  useEffect(() => {
    if (enabled) {
      intervalRef.current = setInterval(extractColor, 2000); // Sync every 2 seconds
    } else {
      restoreOriginalValues();
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [enabled, extractColor, restoreOriginalValues]);
};
