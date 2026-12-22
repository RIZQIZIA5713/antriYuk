import { Platform, useWindowDimensions } from "react-native";

/** Large-screen web only: native and compact web retain their original layout. */
export function useDesktopLayout() {
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === "web" && width >= 1024;
  return { desktop, wide: desktop && width >= 1440 };
}
