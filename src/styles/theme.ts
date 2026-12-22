import { StyleSheet } from "react-native";

export const colors = {
  background: "#FAF6EE",
  surface: "#FFFFFF",
  secondary: "#F3ECD8",
  accentCream: "#F7EBB8",
  primary: "#263B28",
  primarySoft: "#E6EFE7",
  successBg: "#E3F5EA",
  successText: "#1E7A46",
  dangerBg: "#FDECEC",
  dangerText: "#C53030",
  text: "#182219",
  textSecondary: "#526054",
  textLight: "#879489",
  border: "#E6DFCE",
  borderStrong: "#D5CCB6",
  accentYellow: "#92700C",
  accentYellowSoft: "#F7EBB8",
  primaryBright: "#263B28",
  successLight: "#E3F5EA",
  success: "#1E7A46",
  dangerLight: "#FDECEC",
  danger: "#C53030",
};

export const commonStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
  },
  cardText: {
    fontSize: 13.5,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  subtitle: {
    fontSize: 14.5,
    color: colors.textSecondary,
    lineHeight: 21,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.text,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700",
  },

  // Compatibility styles
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  cardElevated: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
});


/** Responsive overrides applied only on large web screens. */
export const desktopStyles = StyleSheet.create({
  content: {
    maxWidth: 1200,
    paddingHorizontal: 36,
    paddingTop: 32,
  },
  focusedContent: {
    maxWidth: 1040,
    paddingHorizontal: 36,
    paddingTop: 32,
  },
  authContent: {
    maxWidth: 520,
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  authCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    padding: 32,
    shadowColor: colors.primary,
    shadowOpacity: 0.09,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "stretch",
    gap: 16,
  },
  half: {
    width: "48%",
    minWidth: 0,
  },
  third: {
    width: "32%",
    minWidth: 0,
  },
  split: {
    flexDirection: "row",
    gap: 24,
    alignItems: "flex-start",
  },
  column: {
    flex: 1,
    minWidth: 0,
  },
  heading: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: "800",
    color: colors.text,
  },
});
