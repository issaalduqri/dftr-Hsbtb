import { Dimensions, PixelRatio, Platform } from "react-native";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const BASE_WIDTH = 375;

export function wp(percentage: number): number {
  return PixelRatio.roundToNearestPixel((SCREEN_WIDTH * percentage) / 100);
}

export function hp(percentage: number): number {
  return PixelRatio.roundToNearestPixel((SCREEN_HEIGHT * percentage) / 100);
}

export function scale(size: number): number {
  const ratio = SCREEN_WIDTH / BASE_WIDTH;
  const scaled = size * Math.min(ratio, 1.4);
  return PixelRatio.roundToNearestPixel(scaled);
}

export function fs(size: number): number {
  const ratio = SCREEN_WIDTH / BASE_WIDTH;
  const scaled = size * Math.min(ratio, 1.3);
  return PixelRatio.roundToNearestPixel(scaled);
}

export const isSmallScreen = SCREEN_WIDTH < 360;
export const isMediumScreen = SCREEN_WIDTH >= 360 && SCREEN_WIDTH < 414;
export const isLargeScreen = SCREEN_WIDTH >= 414 && SCREEN_WIDTH < 768;
export const isTablet = SCREEN_WIDTH >= 768;

export function getMaxContentWidth(): number {
  if (isTablet) return 600;
  return SCREEN_WIDTH;
}

export function getHorizontalPadding(): number {
  if (isTablet) return Math.max((SCREEN_WIDTH - 600) / 2, 24);
  if (isLargeScreen) return 22;
  if (isMediumScreen) return 18;
  return 14;
}

export function getCardPadding(): number {
  if (isTablet) return 20;
  if (isSmallScreen) return 12;
  return 16;
}

export { SCREEN_WIDTH, SCREEN_HEIGHT };
