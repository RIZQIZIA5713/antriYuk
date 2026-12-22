import { Tabs } from "expo-router";
import { View, type ColorValue } from "react-native";
import { colors } from "../../styles/theme";
import { useDesktopLayout } from "../../hooks/useDesktopLayout";

type TabName = "home" | "queues" | "history" | "profile";

function TabGlyph({ name, color }: { name: TabName; color: ColorValue }) {
  if (name === "home") {
    return (
      <View
        style={{
          width: 24,
          height: 24,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: 6,
            borderWidth: 2.4,
            borderColor: color,
            padding: 3,
            justifyContent: "space-between",
          }}
        >
          <View
            style={{
              height: 2.4,
              borderRadius: 2,
              backgroundColor: color,
              width: "100%",
            }}
          />
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-end",
              flex: 1,
              marginTop: 3,
            }}
          >
            <View
              style={{
                width: 4.5,
                height: 4.5,
                borderRadius: 1.5,
                backgroundColor: color,
              }}
            />
            <View
              style={{
                width: 4.5,
                height: 7.5,
                borderTopLeftRadius: 1.5,
                borderTopRightRadius: 1.5,
                backgroundColor: color,
              }}
            />
          </View>
        </View>
      </View>
    );
  }

  if (name === "queues") {
    return (
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 999,
          borderWidth: 2.4,
          borderColor: color,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: 2.4,
            height: 6.5,
            borderRadius: 2,
            backgroundColor: color,
            position: "absolute",
            top: 4,
          }}
        />
        <View
          style={{
            height: 2.4,
            width: 5.5,
            borderRadius: 2,
            backgroundColor: color,
            position: "absolute",
            right: 4.5,
          }}
        />
      </View>
    );
  }

  if (name === "history") {
    return (
      <View
        style={{
          width: 24,
          height: 24,
          justifyContent: "space-between",
          paddingVertical: 2.5,
        }}
      >
        <View
          style={{
            height: 2.4,
            borderRadius: 2,
            backgroundColor: color,
            width: "100%",
          }}
        />
        <View
          style={{
            height: 2.4,
            borderRadius: 2,
            backgroundColor: color,
            width: "100%",
          }}
        />
        <View
          style={{
            height: 2.4,
            borderRadius: 2,
            backgroundColor: color,
            width: "100%",
          }}
        />
      </View>
    );
  }

  return (
    <View
      style={{
        width: 24,
        height: 24,
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 1,
      }}
    >
      <View
        style={{
          width: 8.5,
          height: 8.5,
          borderRadius: 999,
          borderWidth: 2.2,
          borderColor: color,
        }}
      />
      <View
        style={{
          width: 18,
          height: 9,
          borderTopLeftRadius: 9,
          borderTopRightRadius: 9,
          borderWidth: 2.2,
          borderBottomWidth: 0,
          borderColor: color,
        }}
      />
    </View>
  );
}

function TabIcon({
  name,
  color,
  focused,
}: {
  name: TabName;
  color: ColorValue;
  focused: boolean;
}) {
  return (
    <View
      style={{
        width: 56,
        height: 38,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: focused ? colors.secondary : "transparent",
      }}
    >
      <TabGlyph name={name} color={color} />
    </View>
  );
}

export default function TabsLayout() {
  const { desktop } = useDesktopLayout();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarPosition: desktop ? "left" : "bottom",
        tabBarLabelPosition: desktop ? "beside-icon" : undefined,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textLight,
        tabBarStyle: desktop ? {
          backgroundColor: colors.surface,
          borderRightWidth: 1,
          borderRightColor: colors.border,
          width: 224,
          paddingHorizontal: 12,
          paddingTop: 24,
        } : {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: 72,
          paddingTop: 6,
          paddingBottom: 10,
        },
        tabBarItemStyle: desktop ? { marginBottom: 8, borderRadius: 12, minHeight: 48 } : undefined,
        tabBarActiveBackgroundColor: desktop ? colors.primarySoft : undefined,
        tabBarLabelStyle: {
          fontSize: desktop ? 15 : 12,
          fontWeight: "600",
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Beranda",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name="home"
              focused={focused}
              color={focused ? colors.primary : colors.textLight}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="queues"
        options={{
          title: "Antrean",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name="queues"
              focused={focused}
              color={focused ? colors.primary : colors.textLight}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="history"
        options={{
          title: "Riwayat",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name="history"
              focused={focused}
              color={focused ? colors.primary : colors.textLight}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name="profile"
              focused={focused}
              color={focused ? colors.primary : colors.textLight}
            />
          ),
        }}
      />
    </Tabs>
  );
}
